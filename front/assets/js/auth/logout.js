// assets/js/auth/logout.js
// Logout Management

async function handleLogout() {
  const user = AppState.currentUser;

  if (!confirm('Are you sure you want to logout?')) {
    return;
  }

  try {
    // Log activity before clearing state
    if (user && user.full_name) {
      logSystemActivity('User Logout', `${user.full_name} logged out`);
    }

    // Call API logout
    await apiClient.logout();

    // Reset application state
    AppState.reset();

    // Reset all forms
    document.querySelectorAll('form').forEach(form => form.reset());

    // Hide blacklist check section
    const blacklistCheck = document.getElementById('blacklistCheck');
    if (blacklistCheck) blacklistCheck.classList.add('hidden');

    // Redirect to role selection
    showRoleSelection();

    showToast('Logout', 'Successfully logged out', 'info');
    
  } catch (error) {
    console.error('Logout error:', error);
    // Force logout even if API call fails
    AppState.reset();
    showRoleSelection();
  }
}

// Initialize logout button
function initializeLogout() {
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', handleLogout);
    console.log('✅ Logout button listener attached');
  }
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', function() {
  initializeLogout();
});

console.log('✅ Logout module loaded');