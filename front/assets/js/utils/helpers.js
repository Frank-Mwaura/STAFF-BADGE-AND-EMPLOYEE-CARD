// assets/js/utils/helpers.js
// Utility Helper Functions

// ===== UI HELPERS =====

function hideAllSections() {
  document.getElementById('roleSelectionPage')?.classList.add('hidden');
  document.getElementById('loginPage')?.classList.add('hidden');
  document.getElementById('mainApp')?.classList.add('hidden');
  document.getElementById('userInfo')?.classList.add('hidden');
}

function showSection(sectionId) {
  // Hide all content sections
  document.querySelectorAll('.content-section').forEach(section => {
    section.classList.add('hidden');
  });
  
  // Show selected section
  const section = document.getElementById(sectionId);
  if (section) {
    section.classList.remove('hidden');
  }
  
  // Update sidebar active state
  document.querySelectorAll('.menu-link').forEach(link => {
    link.classList.remove('active');
  });
  
  const activeLink = document.querySelector(`[data-section="${sectionId}"]`);
  if (activeLink) {
    activeLink.classList.add('active');
  }
  
  // Load section-specific data
  if (sectionId === 'visitorManagementSection') {
    if (typeof loadVisitorManagement === 'function') loadVisitorManagement();
  } else if (sectionId === 'cardManagementSection') {
    if (typeof loadCardManagement === 'function') loadCardManagement();
    if (typeof loadCards === 'function') loadCards();
  } else if (sectionId === 'employeeBadgeSection') {
    if (typeof loadEmployeeManagement === 'function') loadEmployeeManagement();
  } else if (sectionId === 'userManagementSection') {
    if (typeof loadUserManagement === 'function') loadUserManagement();
  } else if (sectionId === 'reportsSection') {
    if (typeof loadReports === 'function') loadReports();
  }
}

function getCurrentUser() {
  return AppState.getCurrentUser();
}

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const mainContent = document.getElementById('mainContent');
  
  if (window.innerWidth <= 768) {
    sidebar?.classList.toggle('mobile-open');
  } else {
    sidebar?.classList.toggle('collapsed');
    mainContent?.classList.toggle('expanded');
  }
}

// ===== VALIDATION HELPERS =====

function validateField(field) {
  const value = field.value.trim();
  const fieldName = field.name;
  const errorElement = document.getElementById(`${fieldName}Error`);
  
  clearFieldError(field);
  
  if (field.hasAttribute('required') && !value) {
    showFieldError(field, errorElement, 'This field is required');
    return false;
  }
  
  if (field.type === 'email' && value) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) {
      showFieldError(field, errorElement, 'Please enter a valid email address');
      return false;
    }
  }
  
  if (field.name === 'visitorPhone' && value) {
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,}$/;
    if (!phoneRegex.test(value)) {
      showFieldError(field, errorElement, 'Please enter a valid phone number');
      return false;
    }
  }
  
  return true;
}

function showFieldError(field, errorElement, message) {
  field.classList.add('error');
  if (errorElement) {
    errorElement.textContent = message;
    errorElement.style.display = 'block';
  }
  
  // Scroll to first error
  if (!document.querySelector('.form-control.error:first-of-type')) {
    field.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function clearFieldError(field) {
  field.classList.remove('error');
  const fieldName = field.name;
  const errorElement = document.getElementById(`${fieldName}Error`);
  if (errorElement) {
    errorElement.textContent = '';
  }
}

function resetFormErrors() {
  const errorMessages = document.querySelectorAll('.error-message');
  errorMessages.forEach(element => {
    element.textContent = '';
  });
  
  const errorFields = document.querySelectorAll('.form-control.error');
  errorFields.forEach(field => {
    field.classList.remove('error');
  });
}

function isValidCardId(cardId) {
  const cardIdRegex = /^[A-Za-z0-9]{2,20}$/;
  return cardIdRegex.test(cardId);
}

// ===== DATA HELPERS =====

function getTodaysVisitors() {
  const today = new Date().toDateString();
  return AppState.visitors.filter(v => new Date(v.check_in_time).toDateString() === today);
}

function getOverdueVisitors() {
  const now = new Date();
  return AppState.activeVisitors.filter(v => new Date(v.expected_return_time) < now);
}

function getExpiringSoonEmployees() {
  const thirtyDaysFromNow = new Date();
  thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
  return AppState.employees.filter(e => 
    e.badge_valid_until && new Date(e.badge_valid_until) < thirtyDaysFromNow
  );
}

// ===== COMPONENT LOADER =====

async function loadComponent(containerId, componentPath) {
  try {
    const response = await fetch(componentPath);
    const html = await response.text();
    const container = document.getElementById(containerId);
    if (container) {
      container.innerHTML = html;
    }
  } catch (error) {
    console.error(`Failed to load component ${componentPath}:`, error);
  }
}

// ===== LOCAL STORAGE HELPERS =====

function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error('Storage error:', error);
  }
}

function loadFromStorage(key, defaultValue = null) {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error('Storage error:', error);
    return defaultValue;
  }
}

function removeFromStorage(key) {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error('Storage error:', error);
  }
}

// ===== STRING HELPERS =====

function capitalizeFirst(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatPhoneNumber(phone) {
  // Remove all non-numeric characters
  const cleaned = phone.replace(/\D/g, '');
  
  // Format as +254 XXX XXX XXX
  if (cleaned.startsWith('254')) {
    return `+${cleaned.slice(0, 3)} ${cleaned.slice(3, 6)} ${cleaned.slice(6, 9)} ${cleaned.slice(9)}`;
  }
  
  return phone;
}

function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

// ===== ARRAY HELPERS =====

function uniqueById(array, idKey = 'id') {
  const seen = new Set();
  return array.filter(item => {
    const id = item[idKey];
    if (seen.has(id)) {
      return false;
    }
    seen.add(id);
    return true;
  });
}

function sortByKey(array, key, descending = false) {
  return array.sort((a, b) => {
    if (a[key] < b[key]) return descending ? 1 : -1;
    if (a[key] > b[key]) return descending ? -1 : 1;
    return 0;
  });
}

// ===== DEBOUNCE & THROTTLE =====

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

// ===== PRINT HELPER =====

function printElement(elementId) {
  const printContents = document.getElementById(elementId)?.innerHTML;
  if (!printContents) {
    console.error('Print element not found');
    return;
  }
  
  const originalContents = document.body.innerHTML;
  document.body.innerHTML = printContents;
  window.print();
  document.body.innerHTML = originalContents;
  window.location.reload(); // Reload to restore event listeners
}

// ===== EXPORT HELPERS =====

function exportToCSV(data, filename) {
  if (!data || data.length === 0) {
    console.error('No data to export');
    return;
  }
  
  const headers = Object.keys(data[0]);
  const csv = [
    headers.join(','),
    ...data.map(row => headers.map(header => JSON.stringify(row[header])).join(','))
  ].join('\n');
  
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}

function exportToJSON(data, filename) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.URL.revokeObjectURL(url);
}

// ===== ERROR HANDLER =====

function showError(errorContainerId, errorTextId, message) {
  const container = document.getElementById(errorContainerId);
  const textEl = document.getElementById(errorTextId);
  
  if (textEl) textEl.textContent = message;
  if (container) container.classList.remove('hidden');
  
  // Auto-hide after 5 seconds
  setTimeout(() => {
    if (container) container.classList.add('hidden');
  }, 5000);
}

// ===== NETWORK STATUS =====

let isOnline = navigator.onLine;

window.addEventListener('online', function() {
  isOnline = true;
  if (typeof showToast === 'function') {
    showToast('Connection', 'Back online', 'success');
  }
});

window.addEventListener('offline', function() {
  isOnline = false;
  if (typeof showToast === 'function') {
    showToast('Connection', 'Working offline', 'warning');
  }
});

function checkOnlineStatus() {
  return isOnline;
}

// ===== MODAL HELPERS =====

function showModal(modalId) {
  try {
    const modalElement = document.getElementById(modalId);
    if (!modalElement) {
      console.warn(`Modal element #${modalId} not found`);
      return null;
    }

    // Safe Bootstrap modal initialization
    if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
      const modal = new bootstrap.Modal(modalElement);
      modal.show();
      return modal;
    } else {
      // Fallback for when Bootstrap is not available
      modalElement.style.display = 'block';
      modalElement.classList.add('show');
      return null;
    }
  } catch (error) {
    console.error('Error showing modal:', error);
    return null;
  }
}

function hideModal(modalId) {
  try {
    const modalElement = document.getElementById(modalId);
    if (!modalElement) return;

    if (typeof bootstrap !== 'undefined' && bootstrap.Modal) {
      const modal = bootstrap.Modal.getInstance(modalElement);
      if (modal) {
        modal.hide();
      } else {
        modalElement.style.display = 'none';
        modalElement.classList.remove('show');
      }
    } else {
      modalElement.style.display = 'none';
      modalElement.classList.remove('show');
    }
  } catch (error) {
    console.error('Error hiding modal:', error);
  }
}

// ===== SAFE FUNCTION WRAPPERS =====

function safeShowToast(title, message, type = 'info') {
  if (typeof showToast === 'function') {
    showToast(title, message, type);
  } else {
    console.log(`[${type.toUpperCase()}] ${title}: ${message}`);
  }
}

function safeGetCurrentUser() {
  if (typeof AppState !== 'undefined' && typeof AppState.getCurrentUser === 'function') {
    return AppState.getCurrentUser();
  }
  return loadFromStorage('currentUser') || null;
}

// ===== ENHANCED PRINT FUNCTION =====

function safePrintElement(elementId) {
  try {
    const printElement = document.getElementById(elementId);
    if (!printElement) {
      console.error('Print element not found:', elementId);
      return;
    }

    // Create a clone to avoid modifying the original DOM
    const printContents = printElement.cloneNode(true);
    
    // Create a new window for printing
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Print</title>
          <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.1.3/dist/css/bootstrap.min.css" rel="stylesheet">
          <style>
            body { padding: 20px; }
            @media print {
              .no-print { display: none !important; }
            }
          </style>
        </head>
        <body>
          ${printContents.innerHTML}
          <script>
            window.onload = function() {
              window.print();
              setTimeout(() => window.close(), 500);
            }
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
    
  } catch (error) {
    console.error('Print error:', error);
    // Fallback to original method
    const printContents = document.getElementById(elementId)?.innerHTML;
    if (!printContents) return;
    
    const originalContents = document.body.innerHTML;
    document.body.innerHTML = printContents;
    window.print();
    document.body.innerHTML = originalContents;
  }
}

// ===== ENHANCED SECTION MANAGEMENT =====

function safeShowSection(sectionId) {
  try {
    showSection(sectionId);
  } catch (error) {
    console.error('Error showing section:', error);
    // Basic fallback
    document.querySelectorAll('.content-section').forEach(section => {
      section.classList.add('hidden');
    });
    const section = document.getElementById(sectionId);
    if (section) {
      section.classList.remove('hidden');
    }
  }
}

// ===== ERROR BOUNDARY =====

function withErrorHandling(fn, fallbackValue = null) {
  return function(...args) {
    try {
      return fn.apply(this, args);
    } catch (error) {
      console.error('Function error:', error);
      safeShowToast('Error', 'An unexpected error occurred', 'error');
      return fallbackValue;
    }
  };
}

// ===== INITIALIZATION SAFETY =====

function initializeHelpers() {
  // Safe version of existing functions
  window.safeShowToast = safeShowToast;
  window.safeGetCurrentUser = safeGetCurrentUser;
  window.safeShowSection = safeShowSection;
  window.showModal = showModal;
  window.hideModal = hideModal;
  window.safePrintElement = safePrintElement;
  
  console.log('✅ Helpers initialized safely');
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeHelpers);
} else {
  initializeHelpers();
}

console.log('✅ Helpers loaded');