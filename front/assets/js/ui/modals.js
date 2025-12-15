// ======================================================
// Modal Management System (Robust Fix for Bootstrap 5)
// ======================================================

document.addEventListener('DOMContentLoaded', function() {
  console.log('🔄 Initializing modals...');

  // Wait for Bootstrap to be fully loaded
  if (typeof bootstrap === 'undefined' || !bootstrap.Modal) {
    console.error('❌ Bootstrap not loaded! Modals will not work.');
    return;
  }

  initializeModalHandlers();
  console.log('✅ Modal handlers initialized');
});

// ======================================================
// Initialize All Modal Event Handlers
// ======================================================

function initializeModalHandlers() {
  initializeCheckInModal();
  initializeQuickReturnModal();
  initializeBlacklistModal();
  initializeEmployeeBadgeModal();
  initializeAddCardModal();
  initializeAddUserModal();
}

// ======================================================
// Check-In Modal
// ======================================================

function initializeCheckInModal() {
  const modalElement = document.getElementById('checkInModal');
  if (!modalElement) {
    console.warn('⚠️ Check-in modal not found');
    return;
  }

  modalElement.addEventListener('show.bs.modal', function() {
    console.log('📂 Opening check-in modal...');
    try {
      if (typeof loadAvailableCardsForCheckIn === 'function') loadAvailableCardsForCheckIn();
      if (typeof resetFormErrors === 'function') resetFormErrors();
      if (typeof resetModalToLocked === 'function') resetModalToLocked();
    } catch (error) {
      console.error('❌ Error initializing check-in modal:', error);
    }
  });

  modalElement.addEventListener('hidden.bs.modal', function() {
    console.log('📁 Closing check-in modal...');
    try {
      if (typeof clearVisitorForm === 'function') clearVisitorForm();
      if (typeof resetModalToLocked === 'function') resetModalToLocked();
    } catch (error) {
      console.error('❌ Error cleaning up check-in modal:', error);
    }
  });

  console.log('✅ Check-in modal initialized');
}

// ======================================================
// Quick Return Modal
// ======================================================

function initializeQuickReturnModal() {
  const modalElement = document.getElementById('quickReturnModal');
  if (!modalElement) {
    console.warn('⚠️ Quick return modal not found');
    return;
  }

  modalElement.addEventListener('show.bs.modal', function() {
    console.log('📂 Opening quick return modal...');
    try {
      if (typeof loadQuickReturnData === 'function') loadQuickReturnData();
    } catch (error) {
      console.error('❌ Error initializing quick return modal:', error);
    }
  });

  modalElement.addEventListener('hidden.bs.modal', function() {
    console.log('📁 Closing quick return modal...');
    try {
      const form = document.getElementById('quickReturnForm');
      if (form) form.reset();
    } catch (error) {
      console.error('❌ Error cleaning up quick return modal:', error);
    }
  });

  console.log('✅ Quick return modal initialized');
}

// ======================================================
// Blacklist Modal
// ======================================================

function initializeBlacklistModal() {
  const modalElement = document.getElementById('blacklistModal');
  if (!modalElement) {
    console.warn('⚠️ Blacklist modal not found');
    return;
  }

  modalElement.addEventListener('show.bs.modal', function() {
    console.log('📂 Opening blacklist modal...');
    try {
      if (typeof loadBlacklistData === 'function') loadBlacklistData();
    } catch (error) {
      console.error('❌ Error initializing blacklist modal:', error);
    }
  });

  modalElement.addEventListener('hidden.bs.modal', function() {
    console.log('📁 Closing blacklist modal...');
    try {
      const form = document.getElementById('addBlacklistForm');
      if (form) form.reset();
    } catch (error) {
      console.error('❌ Error cleaning up blacklist modal:', error);
    }
  });

  console.log('✅ Blacklist modal initialized');
}

// ======================================================
// Employee Badge Modal
// ======================================================

function initializeEmployeeBadgeModal() {
  const modalElement = document.getElementById('employeeBadgeModal');
  if (!modalElement) {
    console.warn('⚠️ Employee badge modal not found');
    return;
  }

  modalElement.addEventListener('show.bs.modal', function() {
    console.log('📂 Opening employee badge modal...');
    try {
      if (typeof loadEmployeeData === 'function') loadEmployeeData();
    } catch (error) {
      console.error('❌ Error initializing employee badge modal:', error);
    }
  });

  modalElement.addEventListener('hidden.bs.modal', function() {
    console.log('📁 Closing employee badge modal...');
    try {
      const form = document.getElementById('employeeBadgeForm');
      if (form) form.reset();
    } catch (error) {
      console.error('❌ Error cleaning up employee badge modal:', error);
    }
  });

  console.log('✅ Employee badge modal initialized');
}

// ======================================================
// Add Card Modal
// ======================================================

function initializeAddCardModal() {
  const modalElement = document.getElementById('addCardModal');
  if (!modalElement) {
    console.warn('⚠️ Add card modal not found');
    return;
  }

  modalElement.addEventListener('show.bs.modal', function() {
    console.log('📂 Opening add card modal...');
  });

  modalElement.addEventListener('hidden.bs.modal', function() {
    console.log('📁 Closing add card modal...');
    try {
      const form = document.getElementById('addCardForm');
      if (form) form.reset();
    } catch (error) {
      console.error('❌ Error cleaning up add card modal:', error);
    }
  });

  console.log('✅ Add card modal initialized');
}

// ======================================================
// Add User Modal
// ======================================================

function initializeAddUserModal() {
  const modalElement = document.getElementById('addUserModal');
  if (!modalElement) {
    console.warn('⚠️ Add user modal not found');
    return;
  }

  modalElement.addEventListener('show.bs.modal', function() {
    console.log('📂 Opening add user modal...');
  });

  modalElement.addEventListener('hidden.bs.modal', function() {
    console.log('📁 Closing add user modal...');
    try {
      const form = document.getElementById('addUserForm');
      if (form) form.reset();
    } catch (error) {
      console.error('❌ Error cleaning up add user modal:', error);
    }
  });

  console.log('✅ Add user modal initialized');
}

// ======================================================
// Utility Functions for Modal Operations
// ======================================================

function showModal(modalId) {
  try {
    const modalElement = document.getElementById(modalId);
    if (!modalElement) {
      console.error(`❌ Modal '${modalId}' not found`);
      return;
    }

    if (typeof bootstrap === 'undefined' || !bootstrap.Modal) {
      console.error('❌ Bootstrap Modal not available');
      return;
    }

    // Clean up any existing instance completely
    try {
      const existingInstance = bootstrap.Modal.getInstance(modalElement);
      if (existingInstance) {
        console.log(`♻️ Cleaning up existing instance of '${modalId}'`);
        try {
          existingInstance.hide();
        } catch (e) {
          // Ignore hide errors
        }
        try {
          existingInstance.dispose();
        } catch (e) {
          // Ignore dispose errors
        }
      }
    } catch (e) {
      console.log(`⚠️ Could not check for existing instance: ${e.message}`);
    }

    // Small delay to ensure cleanup is complete
    setTimeout(() => {
      try {
        // Create completely new instance with explicit config
        const modalInstance = new bootstrap.Modal(modalElement, {
          backdrop: 'static',
          keyboard: true,
          focus: true
        });

        // Show the modal
        modalInstance.show();
        console.log(`✅ Modal '${modalId}' shown successfully`);
      } catch (showError) {
        console.error(`❌ Error during modal show: ${showError.message}`);
      }
    }, 50);

  } catch (error) {
    console.error(`❌ Error in showModal for '${modalId}':`, error);
  }
}

function hideModal(modalId) {
  try {
    const modalElement = document.getElementById(modalId);
    if (!modalElement) {
      console.error(`❌ Modal '${modalId}' not found`);
      return;
    }

    // Try to get instance and hide
    try {
      const modal = bootstrap.Modal.getInstance(modalElement);
      if (modal && typeof modal.hide === 'function') {
        modal.hide();
        console.log(`✅ Modal '${modalId}' hidden`);
        return;
      }
    } catch (e) {
      console.log(`⚠️ Could not get modal instance: ${e.message}`);
    }

    // Fallback: manual hide
    console.log(`⚠️ Using fallback hide for '${modalId}'`);
    modalElement.classList.remove('show');
    modalElement.style.display = 'none';
    modalElement.setAttribute('aria-hidden', 'true');
    modalElement.removeAttribute('aria-modal');
    modalElement.removeAttribute('role');
    
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    
    // Remove all backdrops
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.remove();
    });

  } catch (error) {
    console.error(`❌ Error hiding modal '${modalId}':`, error);
  }
}

function toggleModal(modalId) {
  try {
    const modalElement = document.getElementById(modalId);
    if (!modalElement) {
      console.error(`❌ Modal '${modalId}' not found`);
      return;
    }

    const isShown = modalElement.classList.contains('show');
    
    if (isShown) {
      hideModal(modalId);
    } else {
      showModal(modalId);
    }
    
    console.log(`✅ Modal '${modalId}' toggled`);
  } catch (error) {
    console.error(`❌ Error toggling modal '${modalId}':`, error);
  }
}

function getModalInstance(modalId) {
  try {
    const modalElement = document.getElementById(modalId);
    if (!modalElement) return null;
    
    if (typeof bootstrap === 'undefined' || !bootstrap.Modal) return null;
    
    return bootstrap.Modal.getInstance(modalElement) || null;
  } catch (error) {
    console.error(`❌ Error getting modal instance '${modalId}':`, error);
    return null;
  }
}

function disposeModal(modalId) {
  try {
    const modalElement = document.getElementById(modalId);
    if (!modalElement) {
      console.error(`❌ Modal '${modalId}' not found`);
      return;
    }

    try {
      const modal = bootstrap.Modal.getInstance(modalElement);
      if (modal && typeof modal.dispose === 'function') {
        modal.dispose();
        console.log(`✅ Modal '${modalId}' disposed`);
      }
    } catch (e) {
      console.log(`⚠️ Could not dispose modal: ${e.message}`);
    }
    
    // Clean up any leftover elements
    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.remove();
    });
    
    document.body.classList.remove('modal-open');
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
    
  } catch (error) {
    console.error(`❌ Error disposing modal '${modalId}':`, error);
  }
}

// ======================================================
// Make functions globally accessible
// ======================================================

window.showModal = showModal;
window.hideModal = hideModal;
window.toggleModal = toggleModal;
window.getModalInstance = getModalInstance;
window.disposeModal = disposeModal;

console.log('✅ Modals module loaded with robust Bootstrap 5 integration');