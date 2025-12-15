// ============================================================
// 🌐 Global Section Management Utilities
// ------------------------------------------------------------
// Controls visibility of major app sections and subsections.
// Handles UI state cleanup, section loading, and modal control.
// ============================================================

window.SectionUtils = {
  sections: ['roleSelectionPage', 'loginPage', 'mainApp'],
  subsections: [
    'dashboardSection',
    'visitorManagement',
    'employeeBadges',
    'userManagement',
    'cardManagement',
    'reports'
  ],

  // ------------------------------------------------------------
  // 🔒 Hide all main and sub sections
  // ------------------------------------------------------------
  hideAll: function() {
    console.groupCollapsed('%c🔄 SectionUtils.hideAll()', 'color:#06b6d4; font-weight:bold;');
    console.log('Hiding all registered sections and subsections...');
    
    [...this.sections, ...this.subsections].forEach(sectionId => {
      const section = document.getElementById(sectionId);
      if (section && !section.classList.contains('hidden')) {
        section.classList.add('hidden');
      }
    });

    // 🧹 Unload modals if ModalManager exists
    if (window.ModalManager && typeof window.ModalManager.unloadAllModals === 'function') {
      try {
        window.ModalManager.unloadAllModals();
        console.log('✅ All modals unloaded successfully');
      } catch (err) {
        console.warn('⚠️ Failed to unload modals:', err);
      }
    }

    console.groupEnd();
  },

  // ------------------------------------------------------------
  // 👁️ Show specific section or subsection
  // ------------------------------------------------------------
  show: async function(sectionId) {
    if (!sectionId) {
      console.error('❌ SectionUtils.show() called without sectionId');
      return false;
    }

    console.groupCollapsed(
      `%c🔄 SectionUtils.show("${sectionId}")`,
      'color:#06b6d4; font-weight:bold;'
    );

    // Hide everything before showing target
    this.hideAll();

    // If target is a subsection, ensure main app is visible first
    if (this.subsections.includes(sectionId)) {
      const mainApp = document.getElementById('mainApp');
      if (mainApp) {
        mainApp.classList.remove('hidden');
        console.log('✅ Main app container made visible');
      } else {
        console.warn('⚠️ mainApp container not found in DOM');
      }
    }

    // Reveal the requested section
    const section = document.getElementById(sectionId);
    if (section) {
      section.classList.remove('hidden');
      console.log(`✅ Section "${sectionId}" is now visible`);

      // Load modals related to this section
      if (this.subsections.includes(sectionId) && window.ModalManager) {
        try {
          await window.ModalManager.loadModalsForSection(sectionId);
          console.log(`✅ Modals loaded for section "${sectionId}"`);
        } catch (err) {
          console.warn(`⚠️ Failed to load modals for ${sectionId}:`, err);
        }
      }

      console.groupEnd();
      return true;
    }

    console.error(`❌ Section not found in DOM: "${sectionId}"`);
    console.groupEnd();
    return false;
  },

  // ------------------------------------------------------------
  // 🚪 Log out current user and reset UI
  // ------------------------------------------------------------
  logout: function() {
    console.groupCollapsed('%c🚪 SectionUtils.logout()', 'color:#f97316; font-weight:bold;');
    try {
      const confirmLogout = confirm('Are you sure you want to log out?');
      if (!confirmLogout) {
        console.log('Logout cancelled by user.');
        console.groupEnd();
        return;
      }

      // Log activity if logger available
      if (typeof logSystemActivity === 'function') {
        logSystemActivity('Logout', 'User logged out of the system', 'user', AppState?.currentUser?.id);
      }

      // Clear AppState and localStorage
      if (window.AppState) {
        if (typeof AppState.clear === 'function') AppState.clear();
        AppState.currentUser = null;
      }

      localStorage.removeItem('authToken');
      localStorage.removeItem('userData');

      // Hide everything and return to login
      this.hideAll();
      this.show('loginPage');

      // Notify user
      if (typeof showToast === 'function') {
        showToast('Logout', 'You have been logged out successfully.', 'info');
      } else {
        console.log('✅ User logged out successfully.');
      }
    } catch (error) {
      console.error('❌ Logout error:', error);
    } finally {
      console.groupEnd();
    }
  }
};

// ============================================================
// 🌍 Global Navigation Wrappers
// ------------------------------------------------------------
// Simplifies navigation calls from event handlers or HTML.
// ============================================================

function showRoleSelection() {
  console.log('🔄 Navigating to Role Selection page...');
  return SectionUtils.show('roleSelectionPage');
}

function showLoginPage() {
  console.log('🔄 Navigating to Login page...');
  return SectionUtils.show('loginPage');
}

function showMainApp() {
  console.log('🔄 Navigating to Main Application...');
  return SectionUtils.show('mainApp');
}

function logoutUser() {
  return SectionUtils.logout();
}

// Make navigation functions globally accessible
window.showRoleSelection = showRoleSelection;
window.showLoginPage = showLoginPage;
window.showMainApp = showMainApp;
window.logoutUser = logoutUser;

console.log('%c✅ SectionUtils loaded successfully', 'color:#16a34a; font-weight:bold;');
