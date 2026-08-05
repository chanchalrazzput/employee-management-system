package com.ems.service;

import com.ems.dao.EmployeeDAO;
import com.ems.dao.EmployeeDAOImpl;
import com.ems.entity.Employee;
import java.util.List;

public class EmployeeServiceImpl implements EmployeeService {

    private final EmployeeDAO employeeDAO;

    public EmployeeServiceImpl() {
        this.employeeDAO = new EmployeeDAOImpl();
    }

    @Override
    public void saveEmployee(Employee emp) {
        // Business logic / validation can be added here
        if (emp.getName() == null || emp.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Employee name cannot be empty.");
        }
        if (emp.getEmail() == null || emp.getEmail().trim().isEmpty()) {
            throw new IllegalArgumentException("Employee email cannot be empty.");
        }
        if (emp.getSalary() < 0) {
            throw new IllegalArgumentException("Salary cannot be negative.");
        }
        employeeDAO.save(emp);
    }

    @Override
    public Employee getEmployee(int id) {
        return employeeDAO.findById(id);
    }

    @Override
    public void updateEmployee(Employee emp) {
        if (emp.getName() == null || emp.getName().trim().isEmpty()) {
            throw new IllegalArgumentException("Employee name cannot be empty.");
        }
        if (emp.getEmail() == null || emp.getEmail().trim().isEmpty()) {
            throw new IllegalArgumentException("Employee email cannot be empty.");
        }
        if (emp.getSalary() < 0) {
            throw new IllegalArgumentException("Salary cannot be negative.");
        }
        employeeDAO.update(emp);
    }

    @Override
    public void deleteEmployee(int id) {
        employeeDAO.delete(id);
    }

    @Override
    public List<Employee> getAllEmployees() {
        return employeeDAO.findAll();
    }
}
