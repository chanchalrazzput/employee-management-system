// State Management
let employees = [];
let departments = [];
let stats = {};

// Chart Instances
let deptChartInstance = null;
let salaryChartInstance = null;

// Initialize App
document.addEventListener("DOMContentLoaded", () => {
    // Initial fetch of data
    fetchData();
    // Initialize Lucide icons
    lucide.createIcons();
});

// Fetch All Data
async function fetchData() {
    try {
        await Promise.all([
            fetchDepartments(),
            fetchEmployees(),
            fetchStats()
        ]);
        
        renderDashboard();
        renderEmployeesTable();
        renderDepartmentsTable();
        updateFiltersAndDropdowns();
        renderCharts();
    } catch (error) {
        console.error("Error loading initial data: ", error);
        showToast("Error loading server data. Is backend running?", "error");
    }
}

// Fetch Functions
async function fetchEmployees() {
    const response = await fetch("/api/employees");
    if (!response.ok) throw new Error("Failed to fetch employees");
    employees = await response.json();
}

async function fetchDepartments() {
    const response = await fetch("/api/departments");
    if (!response.ok) throw new Error("Failed to fetch departments");
    departments = await response.json();
}

async function fetchStats() {
    const response = await fetch("/api/stats");
    if (!response.ok) throw new Error("Failed to fetch stats");
    stats = await response.json();
}

// Switch tabs
function switchTab(tabId) {
    // Update active nav button
    document.querySelectorAll(".nav-item").forEach(btn => btn.classList.remove("active"));
    const activeBtn = document.getElementById(`btn-nav-${tabId}`);
    if (activeBtn) activeBtn.classList.add("active");

    // Update active tab content
    document.querySelectorAll(".tab-content").forEach(content => content.classList.remove("active"));
    const activeTab = document.getElementById(`tab-${tabId}`);
    if (activeTab) activeTab.classList.add("active");

    // Trigger chart resize if switching to dashboard
    if (tabId === 'dashboard') {
        setTimeout(renderCharts, 50);
    }
}

// Render Dashboard
function renderDashboard() {
    // Set Metrics
    document.getElementById("metric-total-employees").textContent = stats.totalEmployees || 0;
    
    const avgSalary = stats.averageSalary || 0;
    document.getElementById("metric-avg-salary").textContent = "$" + avgSalary.toLocaleString(undefined, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    });
    
    document.getElementById("metric-top-dept").textContent = stats.topDepartment || "N/A";
    document.getElementById("metric-total-depts").textContent = stats.totalDepartments || 0;

    // Render Quick Table (last 5 employees)
    const quickTableBody = document.getElementById("dashboard-employees-table");
    quickTableBody.innerHTML = "";

    const sortedEmps = [...employees].sort((a, b) => b.id - a.id).slice(0, 5);
    
    if (sortedEmps.length === 0) {
        quickTableBody.innerHTML = `<tr><td colspan="5" style="text-align: center; color: var(--text-muted);">No employees registered yet.</td></tr>`;
        return;
    }

    sortedEmps.forEach(emp => {
        const row = document.createElement("tr");
        const deptName = emp.department ? emp.department.deptName : "Unassigned";
        const deptBadgeClass = getDeptBadgeClass(deptName);
        
        row.innerHTML = `
            <td>#${emp.id}</td>
            <td style="font-weight: 600;">${escapeHTML(emp.name)}</td>
            <td>${escapeHTML(emp.email)}</td>
            <td>$${emp.salary.toLocaleString()}</td>
            <td><span class="dept-badge ${deptBadgeClass}">${escapeHTML(deptName)}</span></td>
        `;
        quickTableBody.appendChild(row);
    });
}

// Render Employees Tab Table
function renderEmployeesTable() {
    const tableBody = document.getElementById("employees-table-body");
    tableBody.innerHTML = "";

    const filtered = getFilteredEmployees();

    if (filtered.length === 0) {
        document.getElementById("employees-empty-state").style.display = "flex";
        return;
    } else {
        document.getElementById("employees-empty-state").style.display = "none";
    }

    filtered.forEach(emp => {
        const row = document.createElement("tr");
        const deptName = emp.department ? emp.department.deptName : "Unassigned";
        const location = emp.department ? emp.department.location : "N/A";
        const deptBadgeClass = getDeptBadgeClass(deptName);

        row.innerHTML = `
            <td>#${emp.id}</td>
            <td style="font-weight: 600;">${escapeHTML(emp.name)}</td>
            <td>${escapeHTML(emp.email)}</td>
            <td>$${emp.salary.toLocaleString()}</td>
            <td><span class="dept-badge ${deptBadgeClass}">${escapeHTML(deptName)}</span></td>
            <td>${escapeHTML(location)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon btn-edit" onclick="editEmployee(${emp.id})" title="Edit Employee">
                        <i data-lucide="edit-3" style="width:16px;height:16px;"></i>
                    </button>
                    <button class="btn-icon btn-delete" onclick="deleteEmployee(${emp.id})" title="Delete Employee">
                        <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
    lucide.createIcons();
}

// Render Departments Tab Table
function renderDepartmentsTable() {
    const tableBody = document.getElementById("departments-table-body");
    tableBody.innerHTML = "";

    if (departments.length === 0) {
        document.getElementById("departments-empty-state").style.display = "flex";
        return;
    } else {
        document.getElementById("departments-empty-state").style.display = "none";
    }

    departments.forEach(dept => {
        // Calculate headcount
        const headcount = employees.filter(e => e.department && e.department.deptId === dept.deptId).length;
        
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>#${dept.deptId}</td>
            <td style="font-weight: 600;">${escapeHTML(dept.deptName)}</td>
            <td>${escapeHTML(dept.location)}</td>
            <td>
                <span class="dept-badge badge-gray" style="font-weight:700;">
                    ${headcount} ${headcount === 1 ? 'Employee' : 'Employees'}
                </span>
            </td>
            <td>
                <div class="action-buttons">
                    <button class="btn-icon btn-edit" onclick="editDepartment(${dept.deptId})" title="Edit Department">
                        <i data-lucide="edit-3" style="width:16px;height:16px;"></i>
                    </button>
                    <button class="btn-icon btn-delete" onclick="deleteDepartment(${dept.deptId})" title="Delete Department">
                        <i data-lucide="trash-2" style="width:16px;height:16px;"></i>
                    </button>
                </div>
            </td>
        `;
        tableBody.appendChild(row);
    });
    lucide.createIcons();
}

// Update Filters & Select Dropdowns
function updateFiltersAndDropdowns() {
    // Update employee filter dropdown
    const filterSelect = document.getElementById("employee-dept-filter");
    const selectedVal = filterSelect.value;
    filterSelect.innerHTML = `<option value="all">All Departments</option>`;
    
    // Update employee form select
    const formSelect = document.getElementById("emp-form-dept");
    formSelect.innerHTML = `<option value="">Select a department</option>`;

    departments.forEach(dept => {
        const optFilter = document.createElement("option");
        optFilter.value = dept.deptId;
        optFilter.textContent = dept.deptName;
        filterSelect.appendChild(optFilter);

        const optForm = document.createElement("option");
        optForm.value = dept.deptId;
        optForm.textContent = dept.deptName;
        formSelect.appendChild(optForm);
    });

    filterSelect.value = selectedVal;
}

// Search and Filter Employees
function getFilteredEmployees() {
    const searchVal = document.getElementById("employee-search").value.toLowerCase().trim();
    const filterDeptVal = document.getElementById("employee-dept-filter").value;

    return employees.filter(emp => {
        const matchesSearch = emp.name.toLowerCase().includes(searchVal) ||
                              emp.email.toLowerCase().includes(searchVal) ||
                              (emp.department && emp.department.deptName.toLowerCase().includes(searchVal));

        const matchesDept = filterDeptVal === "all" || 
                            (emp.department && emp.department.deptId.toString() === filterDeptVal);

        return matchesSearch && matchesDept;
    });
}

function filterEmployees() {
    renderEmployeesTable();
}

// Employee Modals
function openEmployeeModal() {
    document.getElementById("employee-modal-title").textContent = "Add New Employee";
    document.getElementById("emp-form-id").value = "";
    document.getElementById("employee-form").reset();
    document.getElementById("btn-save-employee").textContent = "Create Employee";
    
    document.getElementById("modal-employee").classList.add("active");
}

function closeEmployeeModal() {
    document.getElementById("modal-employee").classList.remove("active");
}

// Save Employee Form (Add/Update)
async function saveEmployeeForm(e) {
    e.preventDefault();
    
    const id = document.getElementById("emp-form-id").value;
    const name = document.getElementById("emp-form-name").value.trim();
    const email = document.getElementById("emp-form-email").value.trim();
    const salary = parseFloat(document.getElementById("emp-form-salary").value);
    const deptId = parseInt(document.getElementById("emp-form-dept").value);

    if (!name || !email || isNaN(salary) || isNaN(deptId)) {
        showToast("Please fill in all required fields", "warning");
        return;
    }

    const payload = {
        name: name,
        email: email,
        salary: salary,
        department: {
            deptId: deptId
        }
    };

    try {
        let response;
        if (id) {
            // Update
            response = await fetch(`/api/employees/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        } else {
            // Create
            response = await fetch("/api/employees", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        }

        if (!response.ok) {
            const errMsg = await response.text();
            throw new Error(errMsg || "Request failed");
        }

        showToast(id ? "Employee updated successfully!" : "Employee registered successfully!", "success");
        closeEmployeeModal();
        fetchData();
    } catch (error) {
        console.error("Error saving employee:", error);
        showToast(error.message || "Failed to save employee", "error");
    }
}

// Edit Employee (Open Modal and Fill)
function editEmployee(id) {
    const emp = employees.find(e => e.id === id);
    if (!emp) return;

    document.getElementById("employee-modal-title").textContent = "Edit Employee Details";
    document.getElementById("emp-form-id").value = emp.id;
    document.getElementById("emp-form-name").value = emp.name;
    document.getElementById("emp-form-email").value = emp.email;
    document.getElementById("emp-form-salary").value = emp.salary;
    document.getElementById("emp-form-dept").value = emp.department ? emp.department.deptId : "";
    document.getElementById("btn-save-employee").textContent = "Update Details";

    document.getElementById("modal-employee").classList.add("active");
}

// Delete Employee
async function deleteEmployee(id) {
    if (!confirm("Are you sure you want to delete this employee?")) return;

    try {
        const response = await fetch(`/api/employees/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Failed to delete employee");
        }

        showToast("Employee record deleted", "success");
        fetchData();
    } catch (error) {
        console.error("Error deleting employee:", error);
        showToast(error.message || "Failed to delete employee", "error");
    }
}

// Department Modals
function openDepartmentModal() {
    document.getElementById("department-modal-title").textContent = "Add New Department";
    document.getElementById("dept-form-id").value = "";
    document.getElementById("department-form").reset();
    document.getElementById("btn-save-department").textContent = "Create Department";
    
    document.getElementById("modal-department").classList.add("active");
}

function closeDepartmentModal() {
    document.getElementById("modal-department").classList.remove("active");
}

// Save Department Form (Add/Update)
async function saveDepartmentForm(e) {
    e.preventDefault();

    const id = document.getElementById("dept-form-id").value;
    const name = document.getElementById("dept-form-name").value.trim();
    const location = document.getElementById("dept-form-location").value.trim();

    if (!name || !location) {
        showToast("Please fill in all required fields", "warning");
        return;
    }

    const payload = {
        deptName: name,
        location: location
    };

    try {
        let response;
        if (id) {
            response = await fetch(`/api/departments/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        } else {
            response = await fetch("/api/departments", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });
        }

        if (!response.ok) {
            const errMsg = await response.text();
            throw new Error(errMsg || "Request failed");
        }

        showToast(id ? "Department updated successfully!" : "Department created successfully!", "success");
        closeDepartmentModal();
        fetchData();
    } catch (error) {
        console.error("Error saving department:", error);
        showToast(error.message || "Failed to save department", "error");
    }
}

// Edit Department (Open Modal and Fill)
function editDepartment(id) {
    const dept = departments.find(d => d.deptId === id);
    if (!dept) return;

    document.getElementById("department-modal-title").textContent = "Edit Department Info";
    document.getElementById("dept-form-id").value = dept.deptId;
    document.getElementById("dept-form-name").value = dept.deptName;
    document.getElementById("dept-form-location").value = dept.location;
    document.getElementById("btn-save-department").textContent = "Update Info";

    document.getElementById("modal-department").classList.add("active");
}

// Delete Department
async function deleteDepartment(id) {
    if (!confirm("Are you sure you want to delete this department?")) return;

    try {
        const response = await fetch(`/api/departments/${id}`, {
            method: "DELETE"
        });

        if (response.status === 409) {
            const msg = await response.text();
            showToast(msg, "error");
            return;
        }

        if (!response.ok) {
            throw new Error("Failed to delete department");
        }

        showToast("Department deleted", "success");
        fetchData();
    } catch (error) {
        console.error("Error deleting department:", error);
        showToast(error.message || "Failed to delete department", "error");
    }
}

// Render Charts with Chart.js
function renderCharts() {
    // 1. Employee count per department
    const deptCtx = document.getElementById("chart-employees-dept").getContext("2d");
    
    // Group headcount dynamically
    const deptCounts = {};
    departments.forEach(d => {
        deptCounts[d.deptName] = employees.filter(e => e.department && e.department.deptId === d.deptId).length;
    });

    const labels = Object.keys(deptCounts);
    const data = Object.values(deptCounts);

    if (deptChartInstance) deptChartInstance.destroy();
    
    deptChartInstance = new Chart(deptCtx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#3b82f6', // Engineering (Blue)
                    '#8b5cf6', // HR (Purple)
                    '#f59e0b', // Marketing (Yellow/Orange)
                    '#10b981', // Finance (Green)
                    '#64748b'  // Others
                ],
                borderWidth: 2,
                borderColor: '#111524'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        color: '#94a3b8',
                        font: { family: 'Inter', size: 11 }
                    }
                }
            }
        }
    });

    // 2. Average salary per department
    const salaryCtx = document.getElementById("chart-salaries-dept").getContext("2d");
    
    const deptSalaries = {};
    departments.forEach(d => {
        const deptEmps = employees.filter(e => e.department && e.department.deptId === d.deptId);
        const avg = deptEmps.length > 0 
            ? deptEmps.reduce((acc, curr) => acc + curr.salary, 0) / deptEmps.length 
            : 0;
        deptSalaries[d.deptName] = Math.round(avg);
    });

    const salaryLabels = Object.keys(deptSalaries);
    const salaryData = Object.values(deptSalaries);

    if (salaryChartInstance) salaryChartInstance.destroy();

    salaryChartInstance = new Chart(salaryCtx, {
        type: 'bar',
        data: {
            labels: salaryLabels,
            datasets: [{
                label: 'Average Salary ($)',
                data: salaryData,
                backgroundColor: 'rgba(99, 102, 241, 0.45)',
                borderColor: '#6366f1',
                borderWidth: 2,
                borderRadius: 8
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { color: '#94a3b8', font: { family: 'Inter' } }
                },
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: {
                        color: '#94a3b8',
                        font: { family: 'Inter' },
                        callback: function(value) { return '$' + value.toLocaleString(); }
                    }
                }
            }
        }
    });
}

// Helpers
function getDeptBadgeClass(deptName) {
    switch (deptName.toLowerCase()) {
        case 'engineering': return 'badge-blue';
        case 'human resources': return 'badge-purple';
        case 'marketing': return 'badge-orange';
        case 'finance': return 'badge-green';
        default: return 'badge-gray';
    }
}

function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let icon = "info";
    if (type === "success") icon = "check-circle";
    if (type === "error") icon = "alert-circle";
    if (type === "warning") icon = "alert-triangle";

    toast.innerHTML = `
        <i data-lucide="${icon}" style="width:18px;height:18px;"></i>
        <span>${escapeHTML(message)}</span>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();

    // Auto remove after 3s
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag] || tag)
    );
}
