// assets/js/ui/notifications.js
// Toast Notification System

function showToast(title, message, type = 'info') {
  const toastEl = document.getElementById('toastNotification');
  const titleEl = document.getElementById('toastTitle');
  const messageEl = document.getElementById('toastMessage');
  
  if (!toastEl || !titleEl || !messageEl) {
    console.warn('Toast elements not found');
    return;
  }
  
  // Set colors based on type
  const colors = {
    success: 'text-success',
    error: 'text-danger',
    warning: 'text-warning',
    info: 'text-primary'
  };
  
  // Set icons based on type
  const icons = {
    success: '<i class="fas fa-check-circle me-2"></i>',
    error: '<i class="fas fa-times-circle me-2"></i>',
    warning: '<i class="fas fa-exclamation-triangle me-2"></i>',
    info: '<i class="fas fa-info-circle me-2"></i>'
  };
  
  titleEl.innerHTML = (icons[type] || '') + title;
  titleEl.className = `me-auto ${colors[type] || colors.info}`;
  messageEl.textContent = message;
  
  const toast = new bootstrap.Toast(toastEl, {
    autohide: true,
    delay: 5000
  });
  toast.show();
  
  // Log notification
  console.log(`[TOAST] ${type.toUpperCase()}: ${title} - ${message}`);
}

function showSuccessToast(message) {
  showToast('Success', message, 'success');
}

function showErrorToast(message) {
  showToast('Error', message, 'error');
}

function showWarningToast(message) {
  showToast('Warning', message, 'warning');
}

function showInfoToast(message) {
  showToast('Info', message, 'info');
}

// Alert dialog (for confirmations)
function showConfirm(title, message, onConfirm, onCancel = null) {
  const result = confirm(`${title}\n\n${message}`);
  
  if (result && onConfirm) {
    onConfirm();
  } else if (!result && onCancel) {
    onCancel();
  }
  
  return result;
}

// Loading indicator
function showLoading(containerId) {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = `
      <div class="text-center py-4">
        <div class="spinner-border text-primary mb-2" role="status">
          <span class="visually-hidden">Loading...</span>
        </div>
        <p class="text-muted">Loading...</p>
      </div>
    `;
  }
}

function hideLoading(containerId) {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = '';
  }
}

console.log('✅ Notifications loaded');