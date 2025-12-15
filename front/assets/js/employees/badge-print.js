// Badge printing functionality
function printEmployeeBadge(empId = null) {
  if (empId) {
    const employee = AppState.employees.find(e => e.id === empId);
    if (employee) {
      showToast('Success', `Badge printed for ${employee.full_name}`, 'success');
      logSystemActivity('Badge Print', `Employee badge printed for ${employee.id}`);
      window.print();
    }
  } else {
    const form = document.getElementById('employeeBadgeForm');
    if (!form.checkValidity()) {
      showToast('Validation Error', 'Please fill in all required fields', 'error');
      return;
    }
    window.print();
    const modal = bootstrap.Modal.getInstance(document.getElementById('employeeBadgeModal'));
    if (modal) modal.hide();
  }
}

console.log('✅ Badge print module loaded');