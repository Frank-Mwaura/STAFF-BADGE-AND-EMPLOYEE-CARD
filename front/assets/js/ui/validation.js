// Form validation (moved from helpers)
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
      showFieldError(field, errorElement, 'Please enter a valid email');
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

// Auto-validate on blur
document.addEventListener('DOMContentLoaded', function() {
  document.querySelectorAll('input, select, textarea').forEach(field => {
    field.addEventListener('blur', function() {
      if (this.hasAttribute('required') || this.value) {
        validateField(this);
      }
    });
  });
  
  console.log('✅ Validation initialized');
});

console.log('✅ Validation module loaded');