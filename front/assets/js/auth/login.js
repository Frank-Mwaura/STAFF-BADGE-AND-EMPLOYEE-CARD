// assets/js/auth/login.js
// --------------------------------------
// Login Management (Global apiClient Version)
// --------------------------------------

// Handle login form submission
// async function handleLogin(e) {
//   e.preventDefault();
//   console.log('logging in...');
//   return

//   const username = document.getElementById('loginUsername')?.value?.trim();
//   const password = document.getElementById('password')?.value?.trim();

//   // Basic validation
//   if (!username || !password) {
//     showError('loginError', 'loginErrorText', 'Please enter both username and password.');
//     return;
//   }

//   // UI Elements
//   const loginBtn = document.getElementById('loginBtn');
//   const loginSpinner = document.getElementById('loginSpinner');
//   const loginBtnText = document.getElementById('loginBtnText');

//   // Show loading state
//   if (loginSpinner) loginSpinner.classList.remove('hidden');
//   if (loginBtnText) loginBtnText.textContent = 'Logging in...';
//   if (loginBtn) loginBtn.disabled = true;

//   try {
//     // Perform login via global apiClient
//     const response = await apiClient.login(username, password, AppState.currentRole);

//     if (!response || !response.success) {
//       throw new Error(response?.message || 'Login failed. Please try again.');
//     }

//     // Save user details globally
//     AppState.setCurrentUser(response.data.user);

//     // Ensure user's role is set/persisted (use selected role if backend doesn't return one)
//     try {
//       if (!AppState.currentUser.role) AppState.currentUser.role = AppState.currentRole;
//       localStorage.setItem('currentUser', JSON.stringify(AppState.currentUser));
//     } catch (e) {
//       // ignore
//     }

//     // Load dashboard after successful login
//     showMainApp();

//   } catch (error) {
//     console.error('❌ Login error:', error);

//     let userFriendlyMessage = error.message;

//     if (error.message.includes('Invalid credentials') || error.message.includes('Wrong password')) {
//       userFriendlyMessage = 'Invalid username or password. Please try again.';
//       const passwordInput = document.getElementById('password');
//       if (passwordInput) passwordInput.value = '';
//     } else if (error.message.includes('User not found')) {
//       userFriendlyMessage = 'Username not found. Please check your username.';
//     } else if (error.message.includes('Network') || error.message.includes('fetch')) {
//       userFriendlyMessage = 'Network error. Please check your internet connection.';
//     } else if (error.message.includes('Authentication required')) {
//       userFriendlyMessage = 'Session expired. Please login again.';
//       if (typeof handleLogout === 'function') handleLogout();
//       return;
//     }

//     showError('loginError', 'loginErrorText', userFriendlyMessage);

//   } finally {
//     // Reset login button
//     if (loginSpinner) loginSpinner.classList.add('hidden');
//     if (loginBtnText) loginBtnText.textContent = 'Login';
//     if (loginBtn) loginBtn.disabled = false;
//   }
// }
async function handleLogin(e) {
  e.preventDefault();

  const username = document.getElementById('loginUsername')?.value?.trim();
  const password = document.getElementById('password')?.value;
  const role = sessionStorage.getItem('selectedRole');

  if (!username || !password) {
    alert('Please enter username and password');
    return;
  }

  if (!role) {
    alert('Role not selected. Please go back and choose a role.');
    return;
  }

  const submitBtn = e.target.querySelector('button[type="submit"]');
  const originalText = submitBtn.innerHTML;
  submitBtn.disabled = true;
  submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Logging in...`;

  try {
    // This uses your real apiClient from api-client.js
    const response = await apiClient.login(username, password, role);

    if (!response.success) {
      throw new Error(response.message || 'Login failed');
    }

    const user = response.data.user;

    // Save session exactly like your current app expects
    const sessionData = {
      username: user.username || username,
      role: user.role || role,
      loginTime: new Date().toISOString()
    };

    sessionStorage.setItem('userSession', JSON.stringify(sessionData));
    sessionStorage.removeItem('selectedRole');

    // SUCCESS → Show main app (same as your old code)
    document.getElementById('loginPage').classList.add('hidden');
    document.getElementById('mainApp').classList.remove('hidden');
    document.getElementById('mainHeader').classList.remove('hidden');
    document.getElementById('mainFooter').classList.remove('hidden');

    document.getElementById('username').textContent = sessionData.username;
    document.getElementById('userRole').textContent = rolePermissions[sessionData.role]?.name || sessionData.role;

    setupRoleBasedMenu(sessionData.role);
    setupLogoutListener();
    setupTimeUpdater();

    alert(`Welcome back, ${sessionData.username}!`);

  } catch (error) {
    alert('Login Failed: ' + error.message);
    document.getElementById('password').value = '';
    document.getElementById('password').focus();
  } finally {
    submitBtn.innerHTML = originalText;
    submitBtn.disabled = false;
  }
}

// --------------------------------------
// Show main application after successful login
// --------------------------------------
function showMainApp() {
  if (typeof hideAllSections === 'function') hideAllSections();

  const mainApp = document.getElementById('mainApp');
  if (mainApp) mainApp.classList.remove('hidden');

  if (typeof setupRoleInterface === 'function') setupRoleInterface();
  if (typeof loadDashboard === 'function') loadDashboard();

  const userInfo = document.getElementById('userInfo');
  const usernameEl = document.getElementById('username');
  const userRoleEl = document.getElementById('userRole');

  if (userInfo) userInfo.classList.remove('hidden');
  if (usernameEl) usernameEl.textContent = AppState.currentUser?.username || 'User';
  if (userRoleEl) userRoleEl.textContent = AppState.currentUser?.role || 'Role';

  if (typeof showSection === 'function') showSection('dashboardSection');
}

// --------------------------------------
// Setup role-based sidebar and UI
// --------------------------------------
function setupRoleInterface() {
  const role = AppState.currentRole;
  if (!role || !AppConfig?.menus || !AppConfig?.roleInfo) {
    console.warn('⚠️ Missing role configuration');
    return;
  }

  // Sidebar title and description
  const roleTitle = document.getElementById('roleTitle');
  const roleDescription = document.getElementById('roleDescription');

  if (roleTitle) roleTitle.textContent = AppConfig.roleInfo[role]?.title || 'User Portal';
  if (roleDescription) roleDescription.textContent = AppConfig.roleInfo[role]?.description || '';

  // Build sidebar menu
  const sidebarMenu = document.getElementById('sidebarMenu');
  if (!sidebarMenu) return;
  // Replace sidebarMenu node to clear any prior listeners before populating
  let freshSidebar = sidebarMenu.cloneNode(false);
  sidebarMenu.parentNode.replaceChild(freshSidebar, sidebarMenu);
  const newSidebarMenu = document.getElementById('sidebarMenu');
  if (!newSidebarMenu) return;
  newSidebarMenu.innerHTML = '';

  (AppConfig.menus[role] || []).forEach(menu => {
    const li = document.createElement('li');
    li.className = 'menu-item';
    li.innerHTML = `
      <a href="#" class="menu-link" data-section="${menu.id}">
        <i class="${menu.icon}"></i>
        <span>${menu.text}</span>
      </a>
    `;
    newSidebarMenu.appendChild(li);
  });

  // Menu click handling (single fresh listener)
  newSidebarMenu.addEventListener('click', function (e) {
    const target = e.target.closest('.menu-link');
    if (!target) return;

    e.preventDefault();
    const sectionId = target.dataset.section;

    if (typeof showSection === 'function') showSection(sectionId);

    // Update active menu link
    document.querySelectorAll('#sidebarMenu .menu-link').forEach(l => l.classList.remove('active'));
    target.classList.add('active');
  });

  // Set first link as active
  const firstLink = newSidebarMenu.querySelector('.menu-link');
  if (firstLink) firstLink.classList.add('active');

  // After building the menu ensure ViewManager is updated and the correct default section is shown
  try {
    if (window.ViewManager) {
      ViewManager.updateSidebarVisibility(role);
      ViewManager.setRoleSpecificContent(role);
      ViewManager.updateDashboard(role);

      const defaultSection = (ViewManager.roleAccess[role] && ViewManager.roleAccess[role].defaultSection) || 'dashboardSection';
      if (typeof showSection === 'function') showSection(defaultSection);
    }
  } catch (err) {
    console.warn('Error while finalizing role interface:', err);
  }
}

// --------------------------------------
// Initialize login module
// --------------------------------------
function initializeLogin() {
  console.log('🔄 Initializing login functionality...');
  
  // Try to find the login form
  const loginForm = document.getElementById('loginForm');
  console.log(loginForm ? '✅ Login form found' : '❌ Login form not found');
  
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
    console.log('✅ Login form submit handler attached');
  }

  // Try to find the back button
  console.log('🔄 Looking for back button...');
  const backToRoleBtn = document.getElementById('backToRoleBtn');
  console.log(backToRoleBtn ? '✅ Back button found' : '❌ Back button not found');
  
  if (backToRoleBtn) {
    console.log('� Setting up back button handler...');
    
    // Remove any existing click handlers
    backToRoleBtn.replaceWith(backToRoleBtn.cloneNode(true));
    
    // Get the fresh reference after replacing
    const freshBackBtn = document.getElementById('backToRoleBtn');
    
    // Attach new click handler
    freshBackBtn.addEventListener('click', function(e) {
      console.log('🖱️ Back button clicked');
      e.preventDefault();
      
      // Hide login page
      const loginPage = document.getElementById('loginPage');
      if (loginPage) {
        loginPage.classList.add('hidden');
        console.log('✅ Login page hidden');
      }
      
      // Show role selection
      const roleSelectionPage = document.getElementById('roleSelectionPage');
      if (roleSelectionPage) {
        roleSelectionPage.classList.remove('hidden');
        console.log('✅ Role selection page shown');
      }
      
      // Reset app state
      if (typeof AppState !== 'undefined') {
        AppState.setCurrentRole(null);
        console.log('✅ App state reset');
      }
    });
    
    console.log('✅ Back button handler attached');
  }
  
  console.log('✅ Login initialization complete');
}

// --------------------------------------
// Initialize on DOM load
// --------------------------------------
// document.addEventListener('DOMContentLoaded', () => {
//   initializeLogin();
//   console.log('🔐 Login module loaded');
// });
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('loginForm');
  if (form) {
    form.addEventListener('submit', handleLogin);
  }

  // Back button
  const backBtn = document.getElementById('backToRoleBtn');
  if (backBtn) {
    backBtn.addEventListener('click', () => {
      document.getElementById('loginPage').classList.add('hidden');
      document.getElementById('roleSelectionPage').classList.remove('hidden');
      sessionStorage.removeItem('selectedRole');
      document.getElementById('loginForm').reset();
    });
  }
});
