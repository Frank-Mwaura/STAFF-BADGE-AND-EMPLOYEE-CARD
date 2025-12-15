// User management (admin only)
function loadUserManagement() {
  const usersList = document.getElementById('usersList');
  if (!usersList) return;
  
  document.getElementById('totalUsersCount').textContent = AppState.users.length;
  document.getElementById('activeUsersCount').textContent = AppState.users.filter(u => u.status === 'active').length;
  document.getElementById('onlineUsersCount').textContent = '1';
  document.getElementById('adminUsersCount').textContent = AppState.users.filter(u => u.role === 'admin').length;
  
  usersList.innerHTML = AppState.users.map(user => `
    <div class="user-card">
      <div class="d-flex justify-content-between align-items-start">
        <div>
          <h5 class="mb-1">${user.full_name}</h5>
          <p class="text-muted mb-2">@${user.username} • ${user.email}</p>
          <div class="d-flex align-items-center gap-2 mb-2">
            <span class="role-pill">${user.role.toUpperCase()}</span>
            <span class="status-badge ${user.status === 'active' ? 'status-active' : 'status-expired'}">
              ${user.status}
            </span>
          </div>
          <small class="text-muted">
            Last Login: ${user.last_login ? formatDateTime(user.last_login) : 'Never'}
          </small>
        </div>
        <div class="d-flex gap-1">
          <button class="btn btn-sm btn-outline-primary" onclick="editUser('${user.id}')">
            <i class="fas fa-edit"></i>
          </button>
          <button class="btn btn-sm btn-outline-secondary" onclick="resetPassword('${user.id}')">
            <i class="fas fa-key"></i>
          </button>
        </div>
      </div>
    </div>
  `).join('');
}

async function handleCreateUser() {
  const username = document.getElementById('newUsername').value;
  const fullName = document.getElementById('newUserFullName').value;
  const email = document.getElementById('newUserEmail').value;
  const role = document.getElementById('newUserRole').value;
  const password = document.getElementById('newUserPassword').value;
  
  if (!username || !fullName || !email || !role || !password) {
    showToast('Validation Error', 'Please fill in all required fields', 'error');
    return;
  }
  
  const newUser = {
    id: 'U' + Date.now(),
    username, password, role,
    full_name: fullName,
    email, status: 'active',
    last_login: null
  };
  
  AppState.addUser(newUser);
  logSystemActivity('User Creation', `New ${role} user ${username} created`);
  loadUserManagement();
  
  const modal = bootstrap.Modal.getInstance(document.getElementById('addUserModal'));
  if (modal) modal.hide();
  
  showToast('Success', `User ${username} created successfully`, 'success');
  document.getElementById('addUserForm').reset();
}

function editUser(userId) {
  const user = AppState.users.find(u => u.id === userId);
  if (user) showToast('Info', `Editing user: ${user.full_name}`, 'info');
}

function resetPassword(userId) {
  const user = AppState.users.find(u => u.id === userId);
  if (user && confirm(`Reset password for ${user.full_name}?`)) {
    showToast('Success', `Password reset email sent to ${user.email}`, 'success');
    logSystemActivity('Password Reset', `Password reset for user ${user.username}`);
  }
}

document.getElementById('createUserBtn')?.addEventListener('click', handleCreateUser);

console.log('✅ User management module loaded');