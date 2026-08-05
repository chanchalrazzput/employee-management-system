package com.ems.main;

import com.ems.dao.DepartmentDAO;
import com.ems.dao.DepartmentDAOImpl;
import com.ems.entity.Department;
import com.ems.entity.Employee;
import com.ems.service.EmployeeService;
import com.ems.service.EmployeeServiceImpl;
import io.javalin.Javalin;
import io.javalin.http.HttpStatus;
import io.javalin.http.staticfiles.Location;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class Main {

    public static void main(String[] args) {
        // Initialize DAOs and Services
        DepartmentDAO departmentDAO = new DepartmentDAOImpl();
        EmployeeService employeeService = new EmployeeServiceImpl();

        // Seed initial data if database is empty
        seedData(departmentDAO, employeeService);

        // Start Javalin Server
        Javalin app = Javalin.create(config -> {
            // Serve static files from the resources/public directory
            config.staticFiles.add("/public", Location.CLASSPATH);
        }).start(8080);

        System.out.println("--------------------------------------------------");
        System.out.println("Employee Management System Started on Port 8080");
        System.out.println("Access dashboard at: http://localhost:8080/");
        System.out.println("--------------------------------------------------");

        // --- EMPLOYEE ENDPOINTS ---

        // GET all employees
        app.get("/api/employees", ctx -> {
            List<Employee> list = employeeService.getAllEmployees();
            ctx.json(list);
        });

        // GET employee by ID
        app.get("/api/employees/{id}", ctx -> {
            int id = Integer.parseInt(ctx.pathParam("id"));
            Employee emp = employeeService.getEmployee(id);
            if (emp != null) {
                ctx.json(emp);
            } else {
                ctx.status(HttpStatus.NOT_FOUND).result("Employee not found");
            }
        });

        // POST (Create) employee
        app.post("/api/employees", ctx -> {
            try {
                Employee emp = ctx.bodyAsClass(Employee.class);
                if (emp.getDepartment() != null && emp.getDepartment().getDeptId() > 0) {
                    Department dept = departmentDAO.findById(emp.getDepartment().getDeptId());
                    emp.setDepartment(dept);
                } else {
                    emp.setDepartment(null);
                }
                employeeService.saveEmployee(emp);
                ctx.status(HttpStatus.CREATED).json(emp);
            } catch (IllegalArgumentException e) {
                ctx.status(HttpStatus.BAD_REQUEST).result(e.getMessage());
            } catch (Exception e) {
                ctx.status(HttpStatus.INTERNAL_SERVER_ERROR).result("Failed to save employee: " + e.getMessage());
            }
        });

        // PUT (Update) employee
        app.put("/api/employees/{id}", ctx -> {
            try {
                int id = Integer.parseInt(ctx.pathParam("id"));
                Employee empDetails = ctx.bodyAsClass(Employee.class);
                Employee existingEmp = employeeService.getEmployee(id);

                if (existingEmp == null) {
                    ctx.status(HttpStatus.NOT_FOUND).result("Employee not found");
                    return;
                }

                existingEmp.setName(empDetails.getName());
                existingEmp.setEmail(empDetails.getEmail());
                existingEmp.setSalary(empDetails.getSalary());

                if (empDetails.getDepartment() != null && empDetails.getDepartment().getDeptId() > 0) {
                    Department dept = departmentDAO.findById(empDetails.getDepartment().getDeptId());
                    existingEmp.setDepartment(dept);
                } else {
                    existingEmp.setDepartment(null);
                }

                employeeService.updateEmployee(existingEmp);
                ctx.json(existingEmp);
            } catch (IllegalArgumentException e) {
                ctx.status(HttpStatus.BAD_REQUEST).result(e.getMessage());
            } catch (Exception e) {
                ctx.status(HttpStatus.INTERNAL_SERVER_ERROR).result("Failed to update employee: " + e.getMessage());
            }
        });

        // DELETE employee
        app.delete("/api/employees/{id}", ctx -> {
            try {
                int id = Integer.parseInt(ctx.pathParam("id"));
                Employee emp = employeeService.getEmployee(id);
                if (emp != null) {
                    employeeService.deleteEmployee(id);
                    ctx.status(HttpStatus.NO_CONTENT);
                } else {
                    ctx.status(HttpStatus.NOT_FOUND).result("Employee not found");
                }
            } catch (Exception e) {
                ctx.status(HttpStatus.INTERNAL_SERVER_ERROR).result("Failed to delete employee: " + e.getMessage());
            }
        });


        // --- DEPARTMENT ENDPOINTS ---

        // GET all departments
        app.get("/api/departments", ctx -> {
            List<Department> list = departmentDAO.findAll();
            ctx.json(list);
        });

        // GET department by ID
        app.get("/api/departments/{id}", ctx -> {
            int id = Integer.parseInt(ctx.pathParam("id"));
            Department dept = departmentDAO.findById(id);
            if (dept != null) {
                ctx.json(dept);
            } else {
                ctx.status(HttpStatus.NOT_FOUND).result("Department not found");
            }
        });

        // POST (Create) department
        app.post("/api/departments", ctx -> {
            try {
                Department dept = ctx.bodyAsClass(Department.class);
                if (dept.getDeptName() == null || dept.getDeptName().trim().isEmpty()) {
                    ctx.status(HttpStatus.BAD_REQUEST).result("Department name cannot be empty");
                    return;
                }
                departmentDAO.save(dept);
                ctx.status(HttpStatus.CREATED).json(dept);
            } catch (Exception e) {
                ctx.status(HttpStatus.INTERNAL_SERVER_ERROR).result("Failed to save department: " + e.getMessage());
            }
        });

        // PUT (Update) department
        app.put("/api/departments/{id}", ctx -> {
            try {
                int id = Integer.parseInt(ctx.pathParam("id"));
                Department deptDetails = ctx.bodyAsClass(Department.class);
                Department existingDept = departmentDAO.findById(id);

                if (existingDept == null) {
                    ctx.status(HttpStatus.NOT_FOUND).result("Department not found");
                    return;
                }

                if (deptDetails.getDeptName() == null || deptDetails.getDeptName().trim().isEmpty()) {
                    ctx.status(HttpStatus.BAD_REQUEST).result("Department name cannot be empty");
                    return;
                }

                existingDept.setDeptName(deptDetails.getDeptName());
                existingDept.setLocation(deptDetails.getLocation());

                departmentDAO.update(existingDept);
                ctx.json(existingDept);
            } catch (Exception e) {
                ctx.status(HttpStatus.INTERNAL_SERVER_ERROR).result("Failed to update department: " + e.getMessage());
            }
        });

        // DELETE department
        app.delete("/api/departments/{id}", ctx -> {
            try {
                int id = Integer.parseInt(ctx.pathParam("id"));
                Department dept = departmentDAO.findById(id);
                if (dept != null) {
                    // Check if department has employees associated
                    List<Employee> employees = employeeService.getAllEmployees();
                    boolean hasEmployees = employees.stream()
                            .anyMatch(e -> e.getDepartment() != null && e.getDepartment().getDeptId() == id);
                    
                    if (hasEmployees) {
                        ctx.status(HttpStatus.CONFLICT).result("Cannot delete department because it has active employees. Reassign employees first.");
                        return;
                    }
                    
                    departmentDAO.delete(id);
                    ctx.status(HttpStatus.NO_CONTENT);
                } else {
                    ctx.status(HttpStatus.NOT_FOUND).result("Department not found");
                }
            } catch (Exception e) {
                ctx.status(HttpStatus.INTERNAL_SERVER_ERROR).result("Failed to delete department: " + e.getMessage());
            }
        });


        // --- STATS ENDPOINTS FOR DASHBOARD ---
        
        // GET stats summary
        app.get("/api/stats", ctx -> {
            List<Employee> employees = employeeService.getAllEmployees();
            List<Department> departments = departmentDAO.findAll();

            int totalEmployees = employees.size();
            int totalDepartments = departments.size();
            double avgSalary = totalEmployees > 0 
                ? employees.stream().mapToDouble(Employee::getSalary).average().orElse(0.0) 
                : 0.0;

            // Group employee counts by department name
            Map<String, Long> employeeCountByDept = employees.stream()
                .filter(e -> e.getDepartment() != null)
                .collect(Collectors.groupingBy(
                    e -> e.getDepartment().getDeptName(),
                    Collectors.counting()
                ));

            // Populate zero counts for empty departments
            for (Department d : departments) {
                employeeCountByDept.putIfAbsent(d.getDeptName(), 0L);
            }

            // Find top department by employee count
            String topDept = "None";
            long maxCount = -1;
            for (Map.Entry<String, Long> entry : employeeCountByDept.entrySet()) {
                if (entry.getValue() > maxCount) {
                    maxCount = entry.getValue();
                    topDept = entry.getKey();
                }
            }
            if (totalEmployees == 0) {
                topDept = "N/A";
            }

            Map<String, Object> stats = new HashMap<>();
            stats.put("totalEmployees", totalEmployees);
            stats.put("totalDepartments", totalDepartments);
            stats.put("averageSalary", avgSalary);
            stats.put("topDepartment", topDept);
            stats.put("employeeCountByDept", employeeCountByDept);

            ctx.json(stats);
        });
    }

    private static void seedData(DepartmentDAO departmentDAO, EmployeeService employeeService) {
        // If departments already exist, don't seed
        if (!departmentDAO.findAll().isEmpty()) {
            return;
        }

        System.out.println("Database is empty. Seeding initial Departments and Employees...");

        // Create Departments
        Department engineering = new Department("Engineering", "San Francisco");
        Department hr = new Department("Human Resources", "New York");
        Department marketing = new Department("Marketing", "London");
        Department finance = new Department("Finance", "Tokyo");

        departmentDAO.save(engineering);
        departmentDAO.save(hr);
        departmentDAO.save(marketing);
        departmentDAO.save(finance);

        // Create Employees
        employeeService.saveEmployee(new Employee("Alice Johnson", "alice@company.com", 125000.0, engineering));
        employeeService.saveEmployee(new Employee("Bob Smith", "bob@company.com", 98000.0, engineering));
        employeeService.saveEmployee(new Employee("Charlie Brown", "charlie@company.com", 68000.0, hr));
        employeeService.saveEmployee(new Employee("Diana Prince", "diana@company.com", 112000.0, marketing));
        employeeService.saveEmployee(new Employee("Evan Wright", "evan@company.com", 105000.0, finance));
        employeeService.saveEmployee(new Employee("Fiona Gallagher", "fiona@company.com", 92000.0, marketing));

        System.out.println("Data seeding complete!");
    }
}
