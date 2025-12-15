// assets/js/dashboard/dashboard.js
// Dashboard Management - UPDATED VERSION

async function loadDashboard() {
  try {
    console.log('🔄 Loading dashboard stats...');
    
    const response = await apiClient.getDashboardStats(AppState.currentRole);
    
    if (response.success) {
      const stats = response.data;
      updateDashboardStats(stats);
      console.log('✅ Dashboard stats loaded');
    } else {
      throw new Error(response.message || 'Failed to load dashboard');
    }
  } catch (error) {
    console.error('Error loading dashboard:', error);
    
    if (error.message === 'Authentication required') {
      apiClient.clearToken();
      return;
    }
    
    // Fall back to local data
    updateVisitorCounts();
    showNotification('Using offline data - some features may be limited', 'warning');
  }
  
  loadRecentActivity();
}

function updateDashboardStats(stats) {
  const elements = {
    activeVisitorsCount: stats.activeVisitors || 0,
    todayVisitorsCount: stats.todayVisitors || 0,
    availableCardsCount: stats.availableCards || 0,
    blacklistedCount: stats.blacklistedCount || 0,
    totalCardsCount: stats.totalCards || 0,
    inUseCardsCount: stats.inUseCards || 0,
    maintenanceCardsCount: stats.maintenanceCards || 0,
    totalUsersCount: stats.totalUsers || 0,
    activeUsersCount: stats.activeUsers || 0,
    onlineUsersCount: 1, // Current user
    adminUsersCount: stats.adminUsers || 0
  };
  
  Object.entries(elements).forEach(([id, value]) => {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = value;
      // Add animation for value changes
      element.classList.add('value-updated');
      setTimeout(() => element.classList.remove('value-updated'), 1000);
    }
  });
}

function loadRecentActivity() {
  const recentActivity = document.getElementById('recentActivity');
  if (!recentActivity) return;
  
  const role = AppState.currentRole;
  let activities = [...AppState.recentActivity];
  
  if (role === 'reception') {
    activities = activities.filter(a => 
      a.action.includes('Visitor') || a.action.includes('Blacklist')
    );
  }
  
  if (activities.length === 0) {
    recentActivity.innerHTML = `
      <div class="text-center py-4">
        <i class="fas fa-history fa-2x text-muted mb-2"></i>
        <p class="text-muted">No recent activity</p>
      </div>
    `;
    return;
  }
  
  recentActivity.innerHTML = activities.slice(0, 10).map(activity => `
    <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
      <div class="flex-grow-1">
        <div class="d-flex align-items-center mb-1">
          <i class="fas fa-${getActivityIcon(activity.action)} text-primary me-2"></i>
          <strong class="small">${escapeHtml(activity.action)}</strong>
        </div>
        <small class="text-muted d-block">${escapeHtml(activity.description || activity.details || '')}</small>
        ${activity.user ? `<small class="text-info d-block">By: ${escapeHtml(activity.user)}</small>` : ''}
      </div>
      <small class="text-muted text-nowrap ms-2">${getTimeAgo(activity.timestamp || activity.time)}</small>
    </div>
  `).join('');
}

function getActivityIcon(action) {
  const icons = {
    'login': 'sign-in-alt',
    'logout': 'sign-out-alt',
    'checkin': 'user-plus',
    'checkout': 'user-minus',
    'blacklist': 'ban',
    'card': 'id-card',
    'user': 'user-cog'
  };
  
  for (const [key, icon] of Object.entries(icons)) {
    if (action.toLowerCase().includes(key)) {
      return icon;
    }
  }
  
  return 'circle';
}

// ===== VISITOR MANAGEMENT =====
async function loadVisitorManagement() {
  try {
    console.log('🔄 Loading visitor management section...');
    
    // Show loading states
    showLoadingStates();
    
    // Load dashboard stats first
    await loadDashboard();
    
    // Load visitor management components in parallel
    await Promise.all([
      loadActiveVisitors().catch(error => {
        console.error('Error loading active visitors:', error);
        showSectionError('active-visitors-container', 'Failed to load active visitors');
      }),
      loadBlacklist().catch(error => {
        console.error('Error loading blacklist:', error);
        showSectionError('blacklist-container', 'Failed to load blacklist');
      })
    ]);
    
    // Load cards based on user role
    const currentUser = getCurrentUser();
    if (currentUser && (currentUser.role === 'staff' || currentUser.role === 'admin')) {
      await loadCards().catch(error => {
        console.error('Error loading cards:', error);
        showSectionError('cards-container', 'Failed to load cards');
      });
    }
    
    // Always load available cards for check-in
    await loadAvailableCardsForCheckIn().catch(error => {
      console.error('Error loading available cards:', error);
    });
    
    console.log('✅ Visitor management section loaded successfully');
    
  } catch (error) {
    console.error('❌ Failed to load visitor management:', error);
    showNotification('Error loading visitor management section', 'error');
  }
}

// ===== BLACKLIST FUNCTIONS =====
async function loadBlacklist() {
  try {
    console.log('🔄 Loading blacklist...');
    
    const response = await apiClient.getBlacklist();
    
    if (response.success) {
      const blacklist = response.data;
      updateBlacklistDisplay(blacklist);
    } else {
      throw new Error(response.message || 'Failed to load blacklist');
    }
  } catch (error) {
    console.error('❌ Failed to load blacklist:', error);
    updateBlacklistError(error.message);
  }
}

function updateBlacklistDisplay(blacklist) {
  const blacklistContainer = document.getElementById('blacklist-container');
  if (!blacklistContainer) {
    console.warn('⚠️ Blacklist container not found');
    return;
  }
  
  if (!blacklist || blacklist.length === 0) {
    blacklistContainer.innerHTML = `
      <div class="alert alert-info">
        <i class="fas fa-info-circle"></i> No blacklisted persons found.
      </div>
    `;
    return;
  }
  
  blacklistContainer.innerHTML = blacklist.map(person => `
    <div class="card mb-3">
      <div class="card-body">
        <div class="d-flex justify-content-between align-items-start">
          <div class="flex-grow-1">
            <h5 class="card-title">${escapeHtml(person.first_name)} ${escapeHtml(person.surname)}</h5>
            <p class="card-text mb-1">
              <strong>ID:</strong> ${person.id_number ? escapeHtml(person.id_number) : 'N/A'} | 
              <strong>Phone:</strong> ${person.phone ? escapeHtml(person.phone) : 'N/A'}
            </p>
            <p class="card-text mb-1">
              <strong>Reason:</strong> ${escapeHtml(person.reason)}
            </p>
            ${person.reason_details ? `
              <p class="card-text mb-1">
                <strong>Details:</strong> ${escapeHtml(person.reason_details)}
              </p>
            ` : ''}
            <p class="card-text text-muted small">
              <strong>Added:</strong> ${formatDate(person.date_added)} 
              ${person.added_by_name ? `by ${escapeHtml(person.added_by_name)}` : ''}
            </p>
          </div>
          ${getCurrentUser() && getCurrentUser().role === 'admin' ? `
            <div class="ms-3">
              <button class="btn btn-outline-danger btn-sm" 
                onclick="removeFromBlacklist('${person.id}')"
                title="Remove from blacklist">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          ` : ''}
        </div>
      </div>
    </div>
  `).join('');
  
  console.log(`✅ Loaded ${blacklist.length} blacklisted persons`);
}

async function removeFromBlacklist(blacklistId) {
  if (!confirm('Are you sure you want to remove this person from the blacklist?')) {
    return;
  }
  
  const reason = prompt('Please provide a reason for removal:');
  if (!reason || reason.trim() === '') {
    alert('Removal reason is required.');
    return;
  }
  
  try {
    const response = await apiClient.removeFromBlacklist(blacklistId, reason.trim());
    
    if (response.success) {
      showNotification('Person removed from blacklist successfully', 'success');
      await loadBlacklist(); // Refresh the list
    } else {
      throw new Error(response.message || 'Failed to remove from blacklist');
    }
  } catch (error) {
    console.error('❌ Failed to remove from blacklist:', error);
    showNotification(`Error: ${error.message}`, 'error');
  }
}

// ===== UTILITY FUNCTIONS =====
function showLoadingStates() {
  const sections = {
    'active-visitors-container': 'Loading active visitors...',
    'blacklist-container': 'Loading blacklist...',
    'cards-container': 'Loading cards...'
  };
  
  Object.entries(sections).forEach(([containerId, message]) => {
    const container = document.getElementById(containerId);
    if (container) {
      container.innerHTML = `
        <div class="text-center py-4">
          <div class="spinner-border text-primary" role="status">
            <span class="visually-hidden">Loading...</span>
          </div>
          <p class="mt-2 text-muted">${message}</p>
        </div>
      `;
    }
  });
}

function showSectionError(containerId, message) {
  const container = document.getElementById(containerId);
  if (container) {
    container.innerHTML = `
      <div class="alert alert-warning">
        <i class="fas fa-exclamation-triangle"></i>
        ${escapeHtml(message)}
        <button class="btn btn-sm btn-outline-primary ms-2" onclick="retryLoading('${containerId}')">
          <i class="fas fa-redo"></i> Retry
        </button>
      </div>
    `;
  }
}

function retryLoading(containerId) {
  switch (containerId) {
    case 'active-visitors-container':
      loadActiveVisitors();
      break;
    case 'blacklist-container':
      loadBlacklist();
      break;
    case 'cards-container':
      loadCards();
      break;
  }
}

function escapeHtml(unsafe) {
  if (unsafe === null || unsafe === undefined) return '';
  return unsafe
    .toString()
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function formatDate(dateString) {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch (error) {
    return 'Invalid Date';
  }
}

function getTimeAgo(timestamp) {
  if (!timestamp) return 'Unknown time';
  
  const date = new Date(timestamp);
  const now = new Date();
  const diffInSeconds = Math.floor((now - date) / 1000);
  
  if (diffInSeconds < 60) return 'Just now';
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d ago`;
  
  return formatDate(timestamp);
}

function getCurrentUser() {
  return AppState.currentUser || JSON.parse(localStorage.getItem('currentUser') || 'null');
}

function updateVisitorCounts() {
  // Fallback counts when API fails
  const fallbackCounts = {
    activeVisitorsCount: 0,
    todayVisitorsCount: 0,
    availableCardsCount: 0,
    blacklistedCount: 0,
    totalCardsCount: 0,
    inUseCardsCount: 0,
    maintenanceCardsCount: 0,
    totalUsersCount: 0,
    activeUsersCount: 0,
    onlineUsersCount: 1,
    adminUsersCount: 0
  };
  
  updateDashboardStats(fallbackCounts);
}

// ===== CARD MANAGEMENT FUNCTIONS =====
async function loadCards() {
  try {
    const response = await apiClient.getCards();
    if (response.success) {
      updateCardsDisplay(response.data);
    }
  } catch (error) {
    console.error('Error loading cards:', error);
    showSectionError('cards-container', 'Failed to load cards');
  }
}

async function loadAvailableCardsForCheckIn() {
  try {
    const response = await apiClient.getAvailableCards();
    if (response.success) {
      updateAvailableCardsDropdown(response.data);
    }
  } catch (error) {
    console.error('Error loading available cards:', error);
    // Silently fail for available cards dropdown
  }
}

function updateCardsDisplay(cards) {
  const container = document.getElementById('cards-container');
  if (!container) return;
  
  // Implementation for cards display
  // ... your existing cards display logic
}

function updateAvailableCardsDropdown(cards) {
  const dropdown = document.getElementById('cardSelect');
  if (!dropdown) return;
  
  dropdown.innerHTML = '<option value="">Select a card...</option>' +
    cards.map(card => `<option value="${card.id}">${card.id} (${card.card_type})</option>`).join('');
}

console.log('✅ Dashboard module loaded with complete API integration');