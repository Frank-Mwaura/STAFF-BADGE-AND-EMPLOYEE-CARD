/**
 * Employee Badge Management Module
 * Handles employee badge creation and management
 */

// Use global functions and objects - don't redeclare if they exist
if (typeof showToast === 'undefined') {
    var showToast = window.showToast || window.showNotification || function(title, message, type) {
        console.log(`[${type.toUpperCase()}] ${title}: ${message}`);
    };
}

// Log system activity helper
function logSystemActivity(action, description) {
    if (window.Logger) {
        const logger = new window.Logger('BadgeManagement');
        logger.info(`${action}: ${description}`);
    } else {
        console.log(`[BadgeManagement] ${action}: ${description}`);
    }
}

/**
 * Load employee management section
 */
async function loadEmployeeManagement() {
    try {
        const response = await window.apiClient.getEmployees();
        
        if (response.success) {
            if (!window.AppState) window.AppState = {};
            window.AppState.employees = response.data;
            updateEmployeeTable(response.data);
        }
    } catch (error) {
        console.error('Error loading employees:', error);
        showToast('Error', 'Failed to load employee data', 'error');
    }
}

/**
 * Update employee table
 * @param {Array} employees - Employee data
 */
function updateEmployeeTable(employees) {
    const tableBody = document.getElementById('employeeTable');
    
    if (!tableBody) return;
    
    if (!employees || employees.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center text-muted py-4">
                    No employee records found
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = employees.map(emp => {
        const issueDate = new Date(emp.badge_issued_date);
        const isExpiring = emp.badge_valid_until && 
            new Date(emp.badge_valid_until) - new Date() < 30 * 24 * 60 * 60 * 1000;
        
        return `
            <tr>
                <td><strong>${emp.employee_number || emp.id}</strong></td>
                <td>${emp.full_name}</td>
                <td>${emp.department}</td>
                <td>${emp.position}</td>
                <td>
                    <span class="status-badge ${emp.status === 'active' ? 'status-active' : 'status-expired'}">
                        ${emp.status}
                    </span>
                    ${isExpiring ? '<span class="status-badge status-expired ms-1">Expiring</span>' : ''}
                </td>
                <td>${issueDate.toLocaleDateString()}</td>
                <td>${emp.badge_valid_until ? new Date(emp.badge_valid_until).toLocaleDateString() : 'Permanent'}</td>
                <td>
                    <button class="btn btn-sm btn-primary me-1" onclick="editEmployee('${emp.id}')">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="btn btn-sm btn-success me-1" onclick="printEmployeeBadge('${emp.id}')">
                        <i class="fas fa-print"></i>
                    </button>
                    <button class="btn btn-sm btn-outline-secondary" onclick="viewEmployee('${emp.id}')">
                        <i class="fas fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

/**
 * Save employee badge
 */
async function saveEmployeeBadge() {
    console.log('🚀 Starting employee badge save...');
    
    const form = document.getElementById('employeeBadgeForm');
    if (!form || !form.checkValidity()) {
        form?.reportValidity();
        return;
    }

    const token = localStorage.getItem('authToken');
    if (!token) {
        showToast('Error', 'Please login again', 'error');
        return;
    }

    // Prepare FormData
    const formData = new FormData();
    formData.append('employeeId', document.getElementById('empId').value.trim());
    formData.append('employeeNumber', document.getElementById('empId').value.trim());
    formData.append('fullName', document.getElementById('empName').value.trim());
    formData.append('position', document.getElementById('empPosition').value.trim());
    formData.append('department', document.getElementById('empDepartment').value);
    formData.append('employmentType', document.getElementById('empType').value);
    formData.append('validUntil', document.getElementById('empValidUntil').value || '');
    
    // Add photo if present
    const photoInput = document.getElementById('empPhoto');
    if (photoInput.files.length > 0) {
        formData.append('photo', photoInput.files[0]);
    }

    const saveBtn = document.getElementById('saveBadgeBtn');
    const originalHtml = saveBtn?.innerHTML;
    
    if (saveBtn) {
        saveBtn.disabled = true;
        saveBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Saving...';
    }

    try {
        const response = await fetch('http://127.0.0.1:3004/api/employees', {
            method: 'POST',
            headers: { 
                'Authorization': `Bearer ${token}`
            },
            body: formData
        });

        const result = await response.json();
        
        if (!result.success) {
            throw new Error(result.message || 'Save failed');
        }

        console.log('✅ Badge saved successfully:', result.data);
        
        showToast('Success', '✅ Employee badge saved successfully!', 'success');
        logSystemActivity('Badge Save', `Badge saved for ${result.data.employeeId}`);
        
        // Refresh employee list
        await loadEmployeeManagement();
        
        // Close modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('employeeBadgeModal'));
        if (modal) modal.hide();
        
        form.reset();
        updateEmployeePreview();

    } catch (error) {
        console.error('❌ Save error:', error);
        showToast('Save Failed', `❌ ${error.message}`, 'error');
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalHtml || '<i class="fas fa-save me-2"></i>Save Badge';
        }
    }
}

/**
 * Update employee preview in badge modal
 */
function updateEmployeePreview() {
    const name = document.getElementById('empName')?.value || 'Employee Name';
    const id = document.getElementById('empId')?.value || '-';
    const position = document.getElementById('empPosition')?.value || '-';
    const department = document.getElementById('empDepartment')?.value || '-';
    const type = document.getElementById('empType')?.value || '-';
    
    const displayName = document.getElementById('displayName');
    const displayId = document.getElementById('displayId');
    const displayPosition = document.getElementById('displayPosition');
    const displayDepartment = document.getElementById('displayDepartment');
    const displayType = document.getElementById('displayType');
    const displayIssued = document.getElementById('displayIssued');
    
    if (displayName) displayName.textContent = name;
    if (displayId) displayId.textContent = id;
    if (displayPosition) displayPosition.textContent = position;
    if (displayDepartment) displayDepartment.textContent = department;
    if (displayType) displayType.textContent = type;
    if (displayIssued) displayIssued.textContent = new Date().toLocaleDateString();
}

/**
 * Handle employment type change (show/hide validity date)
 */
function handleEmploymentTypeChange() {
    const empType = document.getElementById('empType')?.value;
    const validUntilSection = document.getElementById('validUntilSection');
    const validUntilInput = document.getElementById('empValidUntil');
    
    if (empType === 'permanent') {
        if (validUntilSection) validUntilSection.style.display = 'none';
        if (validUntilInput) validUntilInput.required = false;
    } else {
        if (validUntilSection) validUntilSection.style.display = 'block';
        if (validUntilInput) validUntilInput.required = true;
    }
    
    updateEmployeePreview();
}

/**
 * Handle employee photo upload
 * @param {Event} e - File input change event
 */
function handleEmployeePhoto(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            const photoDisplay = document.getElementById('photoDisplay');
            if (photoDisplay) {
                photoDisplay.innerHTML = `<img src="${e.target.result}" alt="Employee Photo">`;
            }
        };
        reader.readAsDataURL(file);
    }
}

/**
 * Edit employee
 * @param {string} empId - Employee ID
 */
function editEmployee(empId) {
    const employees = window.AppState?.employees || [];
    const employee = employees.find(e => e.id === empId);
    
    if (!employee) {
        showToast('Error', 'Employee not found', 'error');
        return;
    }
    
    // Populate form
    document.getElementById('empId').value = employee.employee_number || employee.id;
    document.getElementById('empName').value = employee.full_name;
    document.getElementById('empPosition').value = employee.position;
    document.getElementById('empDepartment').value = employee.department;
    document.getElementById('empType').value = employee.employment_type;
    
    if (employee.badge_valid_until) {
        document.getElementById('empValidUntil').value = employee.badge_valid_until;
    }
    
    handleEmploymentTypeChange();
    updateEmployeePreview();
    
    // Show modal
    const modal = new bootstrap.Modal(document.getElementById('employeeBadgeModal'));
    modal.show();
}

/**
 * View employee details
 * @param {string} empId - Employee ID
 */
function viewEmployee(empId) {
    const employees = window.AppState?.employees || [];
    const employee = employees.find(e => e.id === empId);
    
    if (!employee) {
        showToast('Error', 'Employee not found', 'error');
        return;
    }
    
    const details = `
Employee Number: ${employee.employee_number || employee.id}
Name: ${employee.full_name}
Position: ${employee.position}
Department: ${employee.department}
Employment Type: ${employee.employment_type}
Status: ${employee.status}
Badge Issued: ${new Date(employee.badge_issued_date).toLocaleDateString()}
Valid Until: ${employee.badge_valid_until ? new Date(employee.badge_valid_until).toLocaleDateString() : 'Permanent'}
    `;
    
    alert(details);
}

/**
 * Print employee badge
 * @param {string} empId - Employee ID
 */
function printEmployeeBadge(empId) {
    const employees = window.AppState?.employees || [];
    const employee = employees.find(e => e.id === empId);
    
    if (!employee) {
        showToast('Error', 'Employee not found', 'error');
        return;
    }
    
    showToast('Print', `Printing badge for ${employee.full_name}`, 'info');
    // Add your print logic here
}

/**
 * Initialize badge management module
 */
function initBadgeManagement() {
    // Save badge button
    const saveBtn = document.getElementById('saveBadgeBtn');
    if (saveBtn) {
        saveBtn.addEventListener('click', saveEmployeeBadge);
    }
    
    // Employment type change
    const empType = document.getElementById('empType');
    if (empType) {
        empType.addEventListener('change', handleEmploymentTypeChange);
    }
    
    // Photo upload
    const empPhoto = document.getElementById('empPhoto');
    if (empPhoto) {
        empPhoto.addEventListener('change', handleEmployeePhoto);
    }
    
    // Auto-update preview
    ['empName', 'empId', 'empPosition', 'empDepartment', 'empType'].forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', updateEmployeePreview);
            element.addEventListener('change', updateEmployeePreview);
        }
    });
    
    // Badge side toggle
    const showFrontBtn = document.getElementById('showFrontBtn');
    const showBackBtn = document.getElementById('showBackBtn');
    const badgeFront = document.getElementById('badgeFront');
    const badgeBack = document.getElementById('badgeBack');
    
    if (showFrontBtn) {
        showFrontBtn.addEventListener('click', function() {
            if (badgeFront) badgeFront.style.display = 'block';
            if (badgeBack) badgeBack.style.display = 'none';
            this.classList.add('active');
            if (showBackBtn) showBackBtn.classList.remove('active');
        });
    }
    
    if (showBackBtn) {
        showBackBtn.addEventListener('click', function() {
            if (badgeFront) badgeFront.style.display = 'none';
            if (badgeBack) badgeBack.style.display = 'block';
            this.classList.add('active');
            if (showFrontBtn) showFrontBtn.classList.remove('active');
        });
    }
    
    console.log('✅ Badge management initialized');
}

// Make all functions globally available
window.loadEmployeeManagement = loadEmployeeManagement;
window.saveEmployeeBadge = saveEmployeeBadge;
window.updateEmployeePreview = updateEmployeePreview;
window.handleEmploymentTypeChange = handleEmploymentTypeChange;
window.handleEmployeePhoto = handleEmployeePhoto;
window.editEmployee = editEmployee;
window.viewEmployee = viewEmployee;
window.printEmployeeBadge = printEmployeeBadge;
window.initBadgeManagement = initBadgeManagement;

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        if (document.getElementById('employeeBadgeModal')) {
            initBadgeManagement();
        }
    }, 1000);
});