// ============================================================
// 🚪 Logout Utility
// ------------------------------------------------------------
// Handles secure user logout, session cleanup, and UI reset.
// Can be used for both manual and automatic logouts.
// ============================================================

window.LogoutUtils = {
  // ------------------------------------------------------------
  // 🧹 Clear all session and local data
  // ------------------------------------------------------------
  clearSession: function() {
    console.log('%c🧹 Clearing session data...', 'color:#f97316; font-weight:bold;');
    try {
      // Clear user data from AppState
      if (window.AppState) {
        if (typeof AppState.clear === 'function') {
          AppState.clear();
        }
        AppState.currentUser = null;
      }

      // Remove stored tokens and user info
      localStorage.removeItem('authToken');
      localStorage.removeItem('userData');
      localStorage.removeItem('otpToken');
      sessionStorage.clear();

      console.log('✅ Session and storage cleared');
    } catch (error) {
      console.error('❌ Error clearing session data:', error);
    }
  },

  // ------------------------------------------------------------
  // 📝 Log the logout activity
  // ------------------------------------------------------------
  logActivity: function(reason = 'User logged out') {
    if (typeof logSystemActivity === 'function' && window.AppState) {
      try {
        const userId = AppState?.currentUser?.id || null;
        logSystemActivity('Logout', reason, 'user', userId);
        console.log(`🪵 Logout logged successfully (${reason})`);
      } catch (err) {
        console.warn('⚠️ Failed to log logout activity:', err);
      }
    } else {
      console.log('ℹ️ logSystemActivity not available; skipping activity log.');
    }
  },

  // ------------------------------------------------------------
  // 👋 Perform logout (manual or automatic)
  // ------------------------------------------------------------
  logout: function(reason = 'User logged out manually') {
    console.groupCollapsed('%c🚪 LogoutUtils.logout()', 'color:#ef4444; font-weight:bold;');
    try {
      const confirmed = reason === 'User logged out manually' ? confirm('Are you sure you want to log out?') : true;
      if (!confirmed) {
        console.log('🚫 Logout cancelled by user.');
        console.groupEnd();
        return;
      }

      // Log the event
      this.logActivity(reason);

      // Clear all session data
      this.clearSession();

      // Reset UI
      if (window.SectionUtils && typeof SectionUtils.hideAll === 'function') {
        SectionUtils.hideAll();
      }
      if (window.SectionUtils && typeof SectionUtils.show === 'function') {
        SectionUtils.show('loginPage');
      }

      // Show notification
      if (typeof showToast === 'function') {
        showToast('Logout', 'You have been logged out successfully.', 'info');
      } else {
        console.log('✅ User logged out successfully.');
      }
    } catch (error) {
      console.error('❌ Logout process failed:', error);
    } finally {
      console.groupEnd();
    }
  },

  // ------------------------------------------------------------
  // ⏱️ Auto logout after inactivity
  // ------------------------------------------------------------
  startAutoLogoutTimer: function(timeoutMinutes = 15) {
    console.log(`⏱️ Auto-logout enabled (${timeoutMinutes} min inactivity).`);

    let logoutTimer;

    const resetTimer = () => {
      clearTimeout(logoutTimer);
      logoutTimer = setTimeout(() => {
        this.logout('Session timed out due to inactivity');
      }, timeoutMinutes * 60 * 1000);
    };

    ['click', 'mousemove', 'keypress', 'scroll', 'touchstart'].forEach(event => {
      window.addEventListener(event, resetTimer);
    });

    resetTimer(); // Start initial timer
  }
};

// ============================================================
// 🌍 Global Shortcut
// ------------------------------------------------------------
// Allows logoutUtils to be called easily from HTML or scripts.
// ============================================================

function logoutUser() {
  return LogoutUtils.logout();
}

window.logoutUser = logoutUser;

console.log('%c✅ LogoutUtils loaded successfully', 'color:#16a34a; font-weight:bold;');
