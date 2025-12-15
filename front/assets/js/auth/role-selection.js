// assets/js/auth/role-selection.js
// Role Selection Management

function showRoleSelection() {
  console.log('📜 Showing role selection page');
  if (typeof hideAllSections !== 'function') {
    console.error('❌ hideAllSections function not found!');
    return;
  }
  
  hideAllSections();
  const roleSelectionPage = document.getElementById('roleSelectionPage');
  if (roleSelectionPage) {
    roleSelectionPage.classList.remove('hidden');
    console.log('✅ Role selection page shown');
  } else {
    console.error('❌ Role selection page element not found!');
  }
}

function showLogin(role) {
  console.log(`📜 Showing login page for role: ${role}`);
  
  if (typeof hideAllSections !== 'function') {
    console.error('❌ hideAllSections function not found!');
    return;
  }
  
  hideAllSections();
  
  // Explicitly hide user info section (contains logout button)
  const userInfo = document.getElementById('userInfo');
  if (userInfo) {
    userInfo.classList.add('hidden');
  }
  
  const loginPage = document.getElementById('loginPage');
  if (loginPage) {
    loginPage.classList.remove('hidden');
  } else {
    console.error('❌ Login page element not found!');
    return;
  }
  
  // Set current role in AppState but do NOT initialize full view yet.
  // The actual view/sidebar should be initialized after successful login
  // to ensure DOM components (sidebar/menu) are present.
  if (typeof AppState !== 'undefined') {
    try {
      AppState.currentRole = role;
      if (typeof AppState.persistRole === 'function') AppState.persistRole(role);
      console.log('✅ Current role set (pending login):', role);
    } catch (error) {
      console.error('❌ Error setting current role:', error);
    }
  } else {
    console.error('❌ AppState not found!');
  }
  
  // Update login form based on role
  const titles = {
    reception: 'Reception Login',
    staff: 'Staff Admin Login',
    admin: 'System Admin Login'
  };
  
  const credentials = {
    reception: 'Reception: reception/demo123',
    staff: 'Staff Admin: staff/demo123',
    admin: 'System Admin: admin/demo123'
  };
  
  const loginTitle = document.getElementById('loginTitle');
  const demoCredentials = document.getElementById('demoCredentials');
  
  if (loginTitle) loginTitle.textContent = titles[role];
  if (demoCredentials) demoCredentials.textContent = credentials[role];
  
  console.log('✅ Login page shown');
}

// Initialize role selection with retry mechanism
function initializeRoleSelection(retryCount = 0) {
  console.log('📜 Initializing role selection...');
  
  const roleCards = document.querySelectorAll('.role-card');
  if (roleCards.length === 0 && retryCount < 5) {
    console.log(`⚠️ Role cards not found, retrying... (${retryCount + 1}/5)`);
    setTimeout(() => initializeRoleSelection(retryCount + 1), 500);
    return;
  }
  
  console.log(`📜 Found ${roleCards.length} role cards`);
  
  roleCards.forEach(card => {
    const role = card.dataset.role;
    console.log(`📜 Setting up click handler for ${role} role`);
    
    // Remove any existing click handlers
    card.removeEventListener('click', card.clickHandler);
    
    // Add new click handler
    card.clickHandler = function() {
      console.log(`🖱️ Role card clicked: ${role}`);
      showLogin(role);
    };
    
    card.addEventListener('click', card.clickHandler);
    
    // Add hover effect class
    card.classList.add('role-card-clickable');
  });
  
  console.log('✅ Role selection initialized');
  
  // Show role selection by default
  if (retryCount === 0) {
    // Small delay to ensure everything is loaded
    setTimeout(showRoleSelection, 100);
  }
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', function() {
  console.log('📜 DOM loaded, initializing role selection...');
  initializeRoleSelection();
});
