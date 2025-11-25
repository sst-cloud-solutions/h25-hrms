// State
let currentUserRole = sessionStorage.getItem('userRole') || 'admin';
let employees = [];
let isClockedIn = false;
let clockInTime = null;
let attendanceHistory = JSON.parse(localStorage.getItem('attendanceHistory')) || [
    { date: '2023-10-25', clockIn: '09:00 AM', clockOut: '05:00 PM', duration: '8h 0m', status: 'PRESENT' },
    { date: '2023-10-24', clockIn: '09:15 AM', clockOut: '05:10 PM', duration: '7h 55m', status: 'PRESENT' },
    { date: '2023-10-23', clockIn: '-', clockOut: '-', duration: '-', status: 'LEAVE' }
];
let expenseClaims = [
    { id: 1, date: '2023-10-20', description: 'Team Lunch', amount: 150.00, status: 'PENDING' }
];
let nextClaimId = 2;

const mockStats = {
    totalEmployees: 0,
    activeShifts: 0,
    pendingClaims: 0,
    payrollProcessed: 0
};

function updateUserContext() {
    // Not needed anymore - role comes from session
}

async function loadPage(page) {
    const mainContent = document.getElementById('main-content');
    document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));

    switch (page) {
        case 'dashboard':
            await renderDashboard(mainContent);
            break;
        case 'employees':
            renderEmployees(mainContent);
            break;
        case 'org-chart':
            renderOrgChart(mainContent);
            break;
        case 'attendance':
            renderAttendance(mainContent);
            break;
        case 'payroll':
            renderPayroll(mainContent);
            break;
        case 'expenses':
            renderExpenses(mainContent);
            break;
        case 'offboarding':
            renderOffboarding(mainContent);
            break;
        default:
            mainContent.innerHTML = `<h1>Welcome</h1>`;
    }
}

async function renderDashboard(container) {
    try {
        const empRes = await fetch('/api/employees');
        const emps = await empRes.json();
        mockStats.totalEmployees = emps.length;
    } catch (e) { console.error(e); }

    container.innerHTML = `
        <h1>Dashboard</h1>
        <p class="mb-4">Welcome back, <strong style="text-transform: capitalize;">${currentUserRole}</strong></p>
        
        <div class="dashboard-grid">
            <div class="card">
                <h3>Total Employees</h3>
                <div class="value">${mockStats.totalEmployees}</div>
            </div>
            <div class="card">
                <h3>Pending Expense Claims</h3>
                <div class="value">3</div>
            </div>
            <div class="card">
                <h3>Today's Attendance</h3>
                <div class="value">95%</div>
            </div>
            <div class="card">
                <h3>Open Positions</h3>
                <div class="value">5</div>
            </div>
        </div>

        <div class="card">
            <h3>Quick Actions</h3>
            <div style="display: flex; gap: 10px; margin-top: 10px;">
                <button onclick="loadPage('employees')">Manage Employees</button>
                <button onclick="loadPage('expenses')">File Expense</button>
                <button onclick="loadPage('attendance')">Clock In</button>
            </div>
        </div>
    `;
}

function renderEmployees(container) {
    // Restrict access for employee role
    if (currentUserRole === 'employee') {
        container.innerHTML = `
            <h1>Employee Management</h1>
            <div class="card" style="background-color: #fee2e2; border-left: 4px solid #ef4444; padding: 20px;">
                <h3 style="color: #991b1b; margin-bottom: 10px;">Access Restricted</h3>
                <p style="color: #7f1d1d;">You do not have permission to access the Employee Management section. This area is restricted to HR Administrators and Managers only.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = `
        <h1>Employee Management</h1>
        ${currentUserRole === 'admin' ? '<button onclick="showAddEmployeeForm()">Add New Employee</button>' : ''}
        <div id="employee-list" style="margin-top: 20px;">
            <p>Loading employees...</p>
        </div>
    `;
    fetchEmployees();
}

async function fetchEmployees() {
    try {
        const response = await fetch('/api/employees');
        let allEmployees = await response.json();
        employees = allEmployees;

        let html = `
            <table>
                <thead>
                    <tr>
                        <th>ID</th>
                        <th>Name</th>
                        <th>Email</th>
                        <th>Job Title</th>
                        <th>Dept</th>
                        <th>Status</th>
                        ${currentUserRole === 'admin' ? '<th>Actions</th>' : ''}
                    </tr>
                </thead>
                <tbody>
        `;

        if (employees.length === 0) {
            html += `<tr><td colspan="7">No employees found.</td></tr>`;
        } else {
            employees.forEach(emp => {
                html += `
                    <tr>
                        <td>${emp.id}</td>
                        <td>${emp.firstName} ${emp.lastName}</td>
                        <td>${emp.email}</td>
                        <td>${emp.jobTitle || '-'}</td>
                        <td>${emp.department ? emp.department.name : '-'}</td>
                        <td><span class="badge badge-success">${emp.status || 'ACTIVE'}</span></td>
                        ${currentUserRole === 'admin' ? `
                        <td>
                            <button onclick="editEmployee(${emp.id})">Edit</button>
                            <button onclick="deleteEmployee(${emp.id})" style="background-color: #ef4444;">Delete</button>
                        </td>` : ''}
                    </tr>
                `;
            });
        }

        html += `</tbody></table>`;
        document.getElementById('employee-list').innerHTML = html;

    } catch (error) {
        console.error('Error fetching employees:', error);
        document.getElementById('employee-list').innerHTML = '<p style="color: red;">Error loading employees.</p>';
    }
}

function renderOrgChart(container) {
    if (employees.length === 0) {
        container.innerHTML = `<h1>Organizational Structure</h1><p>Loading...</p>`;
        fetch('/api/employees')
            .then(r => r.json())
            .then(data => {
                employees = data;
                if (employees.length === 0) {
                    container.innerHTML = `<h1>Organizational Structure</h1><p>No employee data available.</p>`;
                } else {
                    renderOrgChart(container);
                }
            })
            .catch(err => {
                console.error(err);
                container.innerHTML = `<h1>Organizational Structure</h1><p style="color:red">Failed to load data.</p>`;
            });
        return;
    }

    const roots = employees.filter(e => !e.manager);

    function buildTreeHtml(emp) {
        const reports = employees.filter(e => e.manager && e.manager.id === emp.id);
        let html = `
            <li>
                <div class="tree-node">
                    <strong>${emp.firstName} ${emp.lastName}</strong><br>
                    <small>${emp.jobTitle || 'Employee'}</small>
                </div>
        `;
        if (reports.length > 0) {
            html += `<ul>`;
            reports.forEach(report => {
                html += buildTreeHtml(report);
            });
            html += `</ul>`;
        }
        html += `</li>`;
        return html;
    }

    let treeHtml = `<div class="tree"><ul>`;
    if (roots.length === 0 && employees.length > 0) {
        treeHtml += employees.map(e => `<li><div class="tree-node">${e.firstName} ${e.lastName}<br><small>${e.jobTitle}</small></div></li>`).join('');
    } else {
        roots.forEach(root => {
            treeHtml += buildTreeHtml(root);
        });
    }
    treeHtml += `</ul></div>`;

    container.innerHTML = `
        <h1>Organizational Structure</h1>
        <p>Visualizing reporting lines.</p>
        <div style="overflow-x: auto; padding: 20px;">
            ${treeHtml}
        </div>
    `;
}

function renderAttendance(container) {
    const statusText = isClockedIn ? 'Clocked In' : 'Clocked Out';
    const statusColor = isClockedIn ? '#10b981' : '#6b7280';

    let currentSessionInfo = '';
    if (isClockedIn && clockInTime) {
        const now = new Date();
        const duration = calculateDuration(clockInTime, now);
        currentSessionInfo = `<p style="margin-top: 10px; color: #059669; font-weight: 500;">Current session: ${duration}</p>`;
    }

    container.innerHTML = `
        <h1>Attendance & Shifts</h1>
        <div class="card" style="margin-bottom: 20px;">
            <h3>Today's Action</h3>
            <div style="display: flex; gap: 10px; align-items: center;">
                <button onclick="clockIn()" ${isClockedIn ? 'disabled' : ''} style="${isClockedIn ? 'opacity: 0.5; cursor: not-allowed;' : ''}">Clock In</button>
                <button onclick="clockOut()" ${!isClockedIn ? 'disabled' : ''} style="background-color: #ef4444; ${!isClockedIn ? 'opacity: 0.5; cursor: not-allowed;' : ''}">Clock Out</button>
                <span style="margin-left: 20px; font-weight: bold; color: ${statusColor};">Current Status: ${statusText}</span>
            </div>
            ${currentSessionInfo}
        </div>

        <h3>${currentUserRole === 'employee' ? 'My' : 'Team'} Attendance History</h3>
        <table>
            <thead>
                <tr>
                    ${currentUserRole !== 'employee' ? '<th>Employee</th>' : ''}
                    <th>Date</th>
                    <th>Clock In</th>
                    <th>Clock Out</th>
                    <th>Duration</th>
                    <th>Status</th>
                </tr>
            </thead>
            <tbody id="attendance-tbody">
            </tbody>
        </table>
    `;

    renderAttendanceHistory();
}

function renderAttendanceHistory() {
    const tbody = document.getElementById('attendance-tbody');
    if (!tbody) return;

    let html = '';
    attendanceHistory.forEach(record => {
        const statusBadge = record.status === 'PRESENT' ? 'badge-success' :
            record.status === 'LEAVE' ? 'badge-warning' : 'badge-danger';

        html += `
            <tr>
                ${currentUserRole !== 'employee' ? '<td>Alice Johnson</td>' : ''}
                <td>${record.date}</td>
                <td>${record.clockIn}</td>
                <td>${record.clockOut}</td>
                <td>${record.duration}</td>
                <td><span class="badge ${statusBadge}">${record.status}</span></td>
            </tr>
        `;
    });

    if (attendanceHistory.length === 0) {
        html = '<tr><td colspan="6">No attendance records found.</td></tr>';
    }

    tbody.innerHTML = html;
}

function calculateDuration(startTime, endTime) {
    const diff = endTime - startTime;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
}

function formatTime(date) {
    let hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    const minutesStr = minutes < 10 ? '0' + minutes : minutes;
    return `${hours}:${minutesStr} ${ampm}`;
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function clockIn() {
    clockInTime = new Date();
    isClockedIn = true;
    alert('Clocked in successfully at ' + formatTime(clockInTime));
    loadPage('attendance');
}

function clockOut() {
    if (!clockInTime) {
        alert('Error: No clock-in time found!');
        return;
    }

    const clockOutTime = new Date();
    const duration = calculateDuration(clockInTime, clockOutTime);
    const today = formatDate(clockOutTime);

    // Check if there's already a record for today
    const existingIndex = attendanceHistory.findIndex(record => record.date === today);

    const newRecord = {
        date: today,
        clockIn: formatTime(clockInTime),
        clockOut: formatTime(clockOutTime),
        duration: duration,
        status: 'PRESENT'
    };

    if (existingIndex >= 0) {
        // Update existing record
        attendanceHistory[existingIndex] = newRecord;
    } else {
        // Add new record at the beginning
        attendanceHistory.unshift(newRecord);
    }

    // Save to localStorage
    localStorage.setItem('attendanceHistory', JSON.stringify(attendanceHistory));

    isClockedIn = false;
    clockInTime = null;

    alert(`Clocked out successfully!\n\nTotal time worked: ${duration}`);
    loadPage('attendance');
}

function renderPayroll(container) {
    container.innerHTML = `
        <h1>Payroll Management</h1>
        ${currentUserRole === 'admin' ? `
        <div class="card" style="margin-bottom: 20px;">
            <h3>Run Payroll</h3>
            <div class="form-group">
                <label>Select Period</label>
                <select>
                    <option>October 2023</option>
                    <option>September 2023</option>
                </select>
            </div>
            <button onclick="alert('Payroll processed successfully!')">Process Payroll</button>
        </div>
        ` : ''}

        <h3>Payslips</h3>
        <table>
            <thead>
                <tr>
                    <th>Period</th>
                    ${currentUserRole !== 'employee' ? '<th>Employee</th>' : ''}
                    <th>Basic</th>
                    <th>Net Salary</th>
                    <th>Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Oct 2023</td>
                    ${currentUserRole !== 'employee' ? '<td>John Doe</td>' : ''}
                    <td>$5000</td>
                    <td>$4500</td>
                    <td><span class="badge badge-success">PAID</span></td>
                    <td><button onclick="viewPayslip('Oct 2023', 'John Doe')">View Slip</button></td>
                </tr>
            </tbody>
        </table>
    `;
}

function viewPayslip(period, employee) {
    alert(`Payslip for ${employee} - ${period}\n\nBasic Salary: $5,000\nAllowances: $500\nDeductions: $1,000\n-------------------\nNet Salary: $4,500\n\nStatus: PAID`);
}

function renderExpenses(container) {
    container.innerHTML = `
        <h1>Expense Claims</h1>
        <div class="card" style="margin-bottom: 20px;">
            <h3>Submit New Claim</h3>
            <form onsubmit="submitExpenseClaim(event)">
                <div class="form-group">
                    <label>Description</label>
                    <input type="text" id="claimDescription" placeholder="e.g. Travel to Client" required>
                </div>
                <div class="form-group">
                    <label>Amount ($)</label>
                    <input type="number" id="claimAmount" placeholder="0.00" step="0.01" required>
                </div>
                <button type="submit">Submit Claim</button>
            </form>
        </div>

        <h3>Recent Claims</h3>
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Amount</th>
                    <th>Status</th>
                    ${currentUserRole !== 'employee' ? '<th>Action</th>' : ''}
                </tr>
            </thead>
            <tbody id="claims-tbody">
            </tbody>
        </table>
    `;

    renderClaimsList();
}

function renderClaimsList() {
    const tbody = document.getElementById('claims-tbody');
    if (!tbody) return;

    let html = '';
    expenseClaims.forEach(claim => {
        const statusBadge = claim.status === 'PENDING' ? 'badge-warning' :
            claim.status === 'APPROVED' ? 'badge-success' : 'badge-danger';

        html += `
            <tr>
                <td>${claim.date}</td>
                <td>${claim.description}</td>
                <td>$${claim.amount.toFixed(2)}</td>
                <td><span class="badge ${statusBadge}">${claim.status}</span></td>
                ${currentUserRole !== 'employee' && claim.status === 'PENDING' ?
                `<td>
                        <button onclick="approveClaim(${claim.id})">Approve</button> 
                        <button onclick="rejectClaim(${claim.id})" style="background-color: #ef4444;">Reject</button>
                    </td>` :
                currentUserRole !== 'employee' ? '<td>-</td>' : ''}
            </tr>
        `;
    });

    if (expenseClaims.length === 0) {
        html = '<tr><td colspan="5">No claims found.</td></tr>';
    }

    tbody.innerHTML = html;
}

function submitExpenseClaim(event) {
    event.preventDefault();

    const description = document.getElementById('claimDescription').value;
    const amount = parseFloat(document.getElementById('claimAmount').value);

    const newClaim = {
        id: nextClaimId++,
        date: new Date().toISOString().split('T')[0],
        description: description,
        amount: amount,
        status: 'PENDING'
    };

    expenseClaims.unshift(newClaim);

    alert('Expense claim submitted successfully!');
    document.getElementById('claimDescription').value = '';
    document.getElementById('claimAmount').value = '';

    renderClaimsList();
}

function approveClaim(claimId) {
    const claim = expenseClaims.find(c => c.id === claimId);
    if (claim) {
        claim.status = 'APPROVED';
        alert(`Claim "${claim.description}" approved successfully!`);
        renderClaimsList();
    }
}

function rejectClaim(claimId) {
    const claim = expenseClaims.find(c => c.id === claimId);
    if (claim) {
        claim.status = 'REJECTED';
        alert(`Claim "${claim.description}" rejected.`);
        renderClaimsList();
    }
}

function renderOffboarding(container) {
    // For employees, show empty state initially
    if (currentUserRole === 'employee') {
        container.innerHTML = `
            <h1>Offboarding</h1>
            <p>Your exit process information.</p>
            <div class="card" style="background-color: #f3f4f6; padding: 20px; text-align: center;">
                <p style="color: #6b7280;">You currently have no active offboarding process.</p>
                <p style="color: #6b7280; font-size: 14px; margin-top: 10px;">When you initiate your exit process, your checklist and clearance status will appear here.</p>
            </div>
        `;
        return;
    }

    // For admin and manager, show all employees' offboarding
    container.innerHTML = `
        <h1>Offboarding</h1>
        <p>Manage employee exits and clearance.</p>
        
        <table>
            <thead>
                <tr>
                    <th>Employee</th>
                    <th>Resignation Date</th>
                    <th>Last Day</th>
                    <th>Clearance Status</th>
                    <th>Action</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td>Jane Smith</td>
                    <td>2023-10-01</td>
                    <td>2023-10-31</td>
                    <td><span class="badge badge-info">IN PROGRESS</span></td>
                    <td><button onclick="manageChecklist('Jane Smith')">Manage Checklist</button></td>
                </tr>
                <tr>
                    <td>Michael Brown</td>
                    <td>2023-09-15</td>
                    <td>2023-10-15</td>
                    <td><span class="badge badge-success">COMPLETED</span></td>
                    <td><button onclick="manageChecklist('Michael Brown')">View Checklist</button></td>
                </tr>
            </tbody>
        </table>
    `;
}

function manageChecklist(employeeName) {
    const checklist = `
Exit Checklist for ${employeeName}:

✓ IT Equipment Return
✓ Access Card Surrender
✓ Final Payroll Processing
⏳ Exit Interview (Pending)
⏳ Knowledge Transfer (Pending)
⏳ Final Clearance Certificate (Pending)

Status: 50% Complete
    `;

    alert(checklist);
}

function showAddEmployeeForm() {
    const mainContent = document.getElementById('main-content');
    mainContent.innerHTML = `
        <h1>Add New Employee</h1>
        <form onsubmit="createEmployee(event)" style="max-width: 500px;">
            <div class="form-group">
                <label>First Name</label>
                <input type="text" id="firstName" required>
            </div>
            <div class="form-group">
                <label>Last Name</label>
                <input type="text" id="lastName" required>
            </div>
            <div class="form-group">
                <label>Email</label>
                <input type="email" id="email" required>
            </div>
            <div class="form-group">
                <label>Job Title</label>
                <input type="text" id="jobTitle">
            </div>
            <div class="form-group">
                <label>Department</label>
                <select id="departmentId">
                    <option value="">Select Department</option>
                </select>
            </div>
            <button type="submit">Save Employee</button>
            <button type="button" onclick="loadPage('employees')" style="background-color: #6b7280;">Cancel</button>
        </form>
    `;
}

async function createEmployee(event) {
    event.preventDefault();

    const employee = {
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        email: document.getElementById('email').value,
        jobTitle: document.getElementById('jobTitle').value,
        status: 'ACTIVE'
    };

    try {
        const response = await fetch('/api/employees', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(employee)
        });

        if (response.ok) {
            alert('Employee created successfully!');
            loadPage('employees');
        } else {
            alert('Failed to create employee.');
        }
    } catch (error) {
        console.error('Error creating employee:', error);
        alert('Error creating employee.');
    }
}

async function deleteEmployee(id) {
    if (!confirm('Are you sure you want to delete this employee?')) return;

    try {
        const response = await fetch(`/api/employees/${id}`, {
            method: 'DELETE'
        });

        if (response.ok) {
            fetchEmployees();
        } else {
            alert('Failed to delete employee.');
        }
    } catch (error) {
        console.error('Error deleting employee:', error);
    }
}

function editEmployee(id) {
    alert('Edit functionality coming soon for employee ID: ' + id);
}

// Initialize
loadPage('dashboard');
