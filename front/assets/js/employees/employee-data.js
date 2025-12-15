/**
 * Employee Data Handling Module
 * Handles employee data fetching and management
 */

// Use global functions and objects - don't redeclare if they exist
if (typeof showToast === 'undefined') {
    var showToast = window.showToast || window.showNotification || function(title, message, type) {
        console.log(`[${type.toUpperCase()}] ${title}: ${message}`);
    };
}

/**
 * Fetch employee data from API
 */
async function fetchEmployeeData() {
    const empId = document.getElementById('empId')?.value.trim();
    const fetchBtn = document.getElementById('fetchEmployeeBtn');

    if (!empId) {
        showToast('Error', 'Please enter an Employee ID or Number', 'error');
        return;
    }

    // Show loading state
    const originalHtml = fetchBtn?.innerHTML;
    if (fetchBtn) {
        fetchBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading...';
        fetchBtn.disabled = true;
    }

    try {
        // Call API to fetch employee data
        const response = await fetch(`http://127.0.0.1:3004/api/employees/${empId}`);
        
        if (!response.ok) {
            throw new Error('Employee not found');
        }

        const employee = await response.json();

        // Populate form fields
        populateEmployeeForm(employee);

        // Update preview and handle employment type
        if (window.updateEmployeePreview) window.updateEmployeePreview();
        if (window.handleEmploymentTypeChange) window.handleEmploymentTypeChange();

        showToast('Success', `Employee ${employee.full_name} loaded successfully`, 'success');
        
    } catch (error) {
        console.error('Fetch Error:', error);
        showToast('Error', error.message || 'Failed to fetch employee data', 'error');
        
        // Clear form on error
        clearEmployeeForm();
        
    } finally {
        // Reset button state
        if (fetchBtn) {
            fetchBtn.innerHTML = originalHtml || '<i class="fas fa-search me-1"></i>Fetch';
            fetchBtn.disabled = false;
        }
    }
}

/**
 * Populate employee form with fetched data
 * @param {Object} employee - Employee data
 */
function populateEmployeeForm(employee) {
    const fields = {
        'empName': employee.full_name || '',
        'empPosition': employee.position || '',
        'empDepartment': employee.department || '',
        'empType': employee.employment_type || ''
    };
    
    Object.entries(fields).forEach(([id, value]) => {
        const element = document.getElementById(id);
        if (element) element.value = value;
    });
    
    // Handle validity date
    if (employee.badge_valid_until) {
        const validUntilInput = document.getElementById('empValidUntil');
        if (validUntilInput) {
            validUntilInput.value = employee.badge_valid_until;
        }
    }
    
    // Handle photo if exists
    if (employee.photo_url) {
        const photoDisplay = document.getElementById('photoDisplay');
        if (photoDisplay) {
            photoDisplay.innerHTML = `<img src="${employee.photo_url}" alt="${employee.full_name}">`;
        }
    }
}

/**
 * Clear employee form
 */
function clearEmployeeForm() {
    const fields = ['empName', 'empPosition', 'empDepartment', 'empType', 'empValidUntil'];
    
    fields.forEach(id => {
        const element = document.getElementById(id);
        if (element) element.value = '';
    });
    
    const photoDisplay = document.getElementById('photoDisplay');
    if (photoDisplay) {
        photoDisplay.innerHTML = '<i class="fas fa-user"></i>';
    }
}

/**
 * Search employees
 * @param {string} searchTerm - Search term
 */
async function searchEmployees(searchTerm) {
    if (!searchTerm || searchTerm.length < 2) {
        showToast('Info', 'Please enter at least 2 characters to search', 'info');
        return;
    }
    
    try {
        const response = await fetch(`http://127.0.0.1:3004/api/employees/search?q=${encodeURIComponent(searchTerm)}`);
        
        if (!response.ok) {
            throw new Error('Search failed');
        }
        
        const results = await response.json();
        
        displaySearchResults(results);
        
    } catch (error) {
        console.error('Search error:', error);
        showToast('Error', 'Failed to search employees', 'error');
    }
}

/**
 * Display search results
 * @param {Array} results - Search results
 */
function displaySearchResults(results) {
    const resultsContainer = document.getElementById('employeeSearchResults');
    
    if (!resultsContainer) return;
    
    if (results.length === 0) {
        resultsContainer.innerHTML = '<p class="text-muted">No employees found</p>';
        return;
    }
    
    resultsContainer.innerHTML = results.map(emp => `
        <div class="search-result-item" onclick="selectEmployee('${emp.id}')">
            <strong>${emp.full_name}</strong>
            <span class="text-muted">${emp.employee_number || emp.id}</span>
            <br>
            <small>${emp.position} - ${emp.department}</small>
        </div>
    `).join('');
}

/**
 * Select employee from search results
 * @param {string} empId - Employee ID
 */
function selectEmployee(empId) {
    const empIdInput = document.getElementById('empId');
    if (empIdInput) {
        empIdInput.value = empId;
        fetchEmployeeData();
    }
    
    // Clear search results
    const resultsContainer = document.getElementById('employeeSearchResults');
    if (resultsContainer) {
        resultsContainer.innerHTML = '';
    }
}

/**
 * Filter employees by criteria
 * @param {string} filterType - Filter type (active, inactive, expiring)
 */
function filterEmployees(filterType) {
    const tableBody = document.getElementById('employeeTable');
    
    if (!tableBody) return;
    
    const rows = tableBody.querySelectorAll('tr');
    
    rows.forEach(row => {
        const statusBadge = row.querySelector('.status-badge');
        
        if (!statusBadge) return;
        
        let shouldShow = false;
        
        switch(filterType) {
            case 'active':
                shouldShow = statusBadge.textContent.trim() === 'active';
                break;
            case 'inactive':
                shouldShow = statusBadge.textContent.trim() === 'inactive';
                break;
            case 'expiring':
                shouldShow = row.querySelector('.status-expired') !== null;
                break;
            default:
                shouldShow = true;
        }
        
        row.style.display = shouldShow ? '' : 'none';
    });
}

/**
 * Export employees to CSV
 */
function exportEmployeesToCSV() {
    const employees = window.AppState?.employees || [];
    
    if (employees.length === 0) {
        showToast('Info', 'No employees to export', 'info');
        return;
    }
    
    // Create CSV content
    const headers = ['Employee Number', 'Full Name', 'Position', 'Department', 'Employment Type', 'Status', 'Badge Issued', 'Valid Until'];
    const rows = employees.map(emp => [
        emp.employee_number || emp.id,
        emp.full_name,
        emp.position,
        emp.department,
        emp.employment_type,
        emp.status,
        new Date(emp.badge_issued_date).toLocaleDateString(),
        emp.badge_valid_until ? new Date(emp.badge_valid_until).toLocaleDateString() : 'Permanent'
    ]);
    
    const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');
    
    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `employees_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    showToast('Success', 'Employees exported successfully', 'success');
}

/**
 * Validate employee data
 * @param {Object} data - Employee data to validate
 * @returns {Object} Validation result
 */
function validateEmployeeData(data) {
    const errors = [];
    
    if (!data.employeeId || data.employeeId.trim() === '') {
        errors.push('Employee ID is required');
    }
    
    if (!data.fullName || data.fullName.trim() === '') {
        errors.push('Full name is required');
    }
    
    if (!data.position || data.position.trim() === '') {
        errors.push('Position is required');
    }
    
    if (!data.department) {
        errors.push('Department is required');
    }
    
    if (!data.employmentType) {
        errors.push('Employment type is required');
    }
    
    // Validate validity date for non-permanent employees
    if (data.employmentType !== 'permanent' && !data.validUntil) {
        errors.push('Valid until date is required for non-permanent employees');
    }
    
    return {
        isValid: errors.length === 0,
        errors: errors
    };
}

/**
 * Get employee statistics
 * @returns {Object} Employee statistics
 */
function getEmployeeStatistics() {
    const employees = window.AppState?.employees || [];
    
    const stats = {
        total: employees.length,
        active: employees.filter(e => e.status === 'active').length,
        inactive: employees.filter(e => e.status === 'inactive').length,
        permanent: employees.filter(e => e.employment_type === 'permanent').length,
        contract: employees.filter(e => e.employment_type === 'contract').length,
        intern: employees.filter(e => e.employment_type === 'intern').length,
        temporary: employees.filter(e => e.employment_type === 'temporary').length,
        expiring: employees.filter(e => {
            if (!e.badge_valid_until) return false;
            const daysUntilExpiry = (new Date(e.badge_valid_until) - new Date()) / (1000 * 60 * 60 * 24);
            return daysUntilExpiry > 0 && daysUntilExpiry <= 30;
        }).length
    };
    
    return stats;
}

/**
 * Initialize employee data module
 */
function initEmployeeData() {
    // Fetch button
    const fetchBtn = document.getElementById('fetchEmployeeBtn');
    if (fetchBtn) {
        fetchBtn.addEventListener('click', fetchEmployeeData);
    }
    
    // Search functionality
    const searchInput = document.getElementById('employeeSearch');
    if (searchInput) {
        let searchTimeout;
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchEmployees(this.value);
            }, 500);
        });
    }
    
    // Filter functionality
    const filterSelect = document.getElementById('employeeFilter');
    if (filterSelect) {
        filterSelect.addEventListener('change', function() {
            filterEmployees(this.value);
        });
    }
    
    // Export button
    const exportBtn = document.getElementById('exportEmployeesBtn');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportEmployeesToCSV);
    }
    
    console.log('✅ Employee data module initialized');
}

// Make all functions globally available
window.fetchEmployeeData = fetchEmployeeData;
window.searchEmployees = searchEmployees;
window.filterEmployees = filterEmployees;
window.exportEmployeesToCSV = exportEmployeesToCSV;
window.validateEmployeeData = validateEmployeeData;
window.getEmployeeStatistics = getEmployeeStatistics;
window.initEmployeeData = initEmployeeData;
window.selectEmployee = selectEmployee;

// Auto-initialize when DOM is ready
document.addEventListener('DOMContentLoaded', function() {
    setTimeout(() => {
        if (document.getElementById('fetchEmployeeBtn')) {
            initEmployeeData();
        }
    }, 1000);
});