// =============================================================
// APPLICATION STATE MANAGEMENT - COMPLETE & FIXED
// File: assets/js/core/app-state.js
// =============================================================

console.log('🔄 Loading Application State...');

// =============================================================
// GLOBAL APPLICATION STATE
// =============================================================

window.AppState = {
  // Authentication & User
  currentUser: null,
  currentRole: null,
  isAuthenticated: false,
  token: null,
  lastLogin: null,
  
  // Data Collections
  physicalCards: [],
  visitors: [],
  employees: [],
  users: [],
  blacklist: [],
  activityLog: [],
  
  // System Settings
  settings: {
    autoLogoutMinutes: 60,
    maxVisitorsPerDay: 100,
    cardValidityDays: 365,
    requirePhoto: false,
    enableNotifications: true
  },
  
  // UI State
  ui: {
    currentSection: 'dashboardSection',
    sidebarCollapsed: false,
    darkMode: false,
    notifications: []
  },
  
  // Statistics (cached)
  stats: {
    totalVisitors: 0,
    activeVisitors: 0,
    todayVisitors: 0,
    availableCards: 0,
    blacklistedCount: 0,
    lastUpdated: null
  },
  
  // Initialization flag
  initialized: false
};

// =============================================================
// INITIALIZATION
// =============================================================

function initializeAppState() {
  console.log('🔧 Initializing AppState...');
  
  try {
    // Try to load from localStorage
    loadFromStorage();
    
    // Setup auto-save
    setupAutoSave();
    
    // Setup data validation
    validateDataStructures();
    
    AppState.initialized = true;
    console.log('✅ AppState initialized successfully');
    console.log('📊 Initial state:', {
      cards: AppState.physicalCards.length,
      visitors: AppState.visitors.length,
      employees: AppState.employees.length,
      users: AppState.users.length
    });
    
  } catch (error) {
    console.error('❌ Failed to initialize AppState:', error);
    // Initialize with defaults
    initializeWithDefaults();
  }
}

// =============================================================
// DATA MANAGEMENT FUNCTIONS
// =============================================================

// ========== CARD MANAGEMENT ==========

AppState.addCard = function(cardData) {
  console.log('➕ Adding card:', cardData);
  
  if (!cardData || !cardData.id) {
    console.error('❌ Invalid card data');
    return { success: false, message: 'Invalid card data' };
  }
  
  // Check for duplicates
  const exists = AppState.physicalCards.find(c => c.id === cardData.id);
  if (exists) {
    console.warn(`⚠️ Card ${cardData.id} already exists`);
    return { success: false, message: `Card ${cardData.id} already exists` };
  }
  
  try {
    // Create complete card object
    const newCard = {
      id: cardData.id,
      type: cardData.type || 'visitor',
      color: cardData.color || 'blue',
      rfid_code: cardData.rfid_code || null,
      status: cardData.status || 'available',
      notes: cardData.notes || '',
      date_added: cardData.date_added || new Date().toISOString(),
      assignedTo: cardData.assignedTo || null,
      assigned_date: cardData.assigned_date || null,
      last_used: cardData.last_used || null,
      history: []
    };
    
    // Add to state
    AppState.physicalCards.push(newCard);
    
    // Update stats
    updateStats();
    
    // Log activity
    logActivity('CARD_ADDED', `Card ${cardData.id} added to system`, newCard);
    
    // Dispatch event
    dispatchEvent('cardsUpdated', { cards: AppState.physicalCards });
    
    console.log('✅ Card added successfully:', newCard);
    return { 
      success: true, 
      message: `Card ${cardData.id} added successfully`,
      card: newCard 
    };
    
  } catch (error) {
    console.error('❌ Error adding card:', error);
    return { success: false, message: error.message };
  }
};

AppState.updateCardStatus = function(cardId, newStatus, notes = '') {
  const card = AppState.physicalCards.find(c => c.id === cardId);
  if (!card) {
    console.error(`❌ Card ${cardId} not found`);
    return { success: false, message: `Card ${cardId} not found` };
  }
  
  const oldStatus = card.status;
  card.status = newStatus;
  card.notes = notes ? `${card.notes}\n${new Date().toLocaleString()}: ${notes}`.trim() : card.notes;
  
  // Add to history
  card.history.push({
    date: new Date().toISOString(),
    action: 'STATUS_CHANGE',
    from: oldStatus,
    to: newStatus,
    notes: notes
  });
  
  // Update stats
  updateStats();
  
  // Log activity
  logActivity('CARD_STATUS_CHANGED', `Card ${cardId} status changed from ${oldStatus} to ${newStatus}`, {
    cardId, oldStatus, newStatus
  });
  
  console.log(`✅ Card ${cardId} status updated: ${oldStatus} → ${newStatus}`);
  return { success: true, message: `Card status updated successfully` };
};

AppState.assignCard = function(cardId, visitorId, visitorName) {
  const card = AppState.physicalCards.find(c => c.id === cardId);
  if (!card) {
    return { success: false, message: `Card ${cardId} not found` };
  }
  
  if (card.status === 'in-use') {
    return { success: false, message: `Card ${cardId} is already in use` };
  }
  
  card.status = 'in-use';
  card.assignedTo = visitorId;
  card.assigned_date = new Date().toISOString();
  card.assigned_name = visitorName;
  
  // Add to history
  card.history.push({
    date: new Date().toISOString(),
    action: 'ASSIGNED',
    to: visitorId,
    visitorName: visitorName
  });
  
  // Update stats
  updateStats();
  
  // Log activity
  logActivity('CARD_ASSIGNED', `Card ${cardId} assigned to ${visitorName}`, {
    cardId, visitorId, visitorName
  });
  
  return { success: true, message: `Card ${cardId} assigned to ${visitorName}` };
};

AppState.unassignCard = function(cardId) {
  const card = AppState.physicalCards.find(c => c.id === cardId);
  if (!card) {
    return { success: false, message: `Card ${cardId} not found` };
  }
  
  const visitorName = card.assigned_name || 'Unknown';
  card.status = 'available';
  card.assignedTo = null;
  card.assigned_date = null;
  card.assigned_name = null;
  card.last_used = new Date().toISOString();
  
  // Add to history
  card.history.push({
    date: new Date().toISOString(),
    action: 'UNASSIGNED',
    from: visitorName
  });
  
  // Update stats
  updateStats();
  
  // Log activity
  logActivity('CARD_RETURNED', `Card ${cardId} returned by ${visitorName}`, { cardId, visitorName });
  
  return { success: true, message: `Card ${cardId} returned successfully` };
};

AppState.getCard = function(cardId) {
  return AppState.physicalCards.find(c => c.id === cardId);
};

AppState.getCardsByStatus = function(status) {
  return AppState.physicalCards.filter(c => c.status === status);
};

AppState.getAvailableCards = function() {
  return AppState.physicalCards.filter(c => c.status === 'available');
};

// ========== VISITOR MANAGEMENT ==========

AppState.addVisitor = function(visitorData) {
  const visitorId = 'V' + Date.now().toString().slice(-6);
  
  const newVisitor = {
    id: visitorId,
    ...visitorData,
    check_in: new Date().toISOString(),
    check_out: null,
    status: 'active',
    assigned_card: null,
    photo: visitorData.photo || null
  };
  
  AppState.visitors.push(newVisitor);
  
  // Update stats
  updateStats();
  
  // Log activity
  logActivity('VISITOR_CHECKED_IN', `Visitor ${visitorData.firstName} ${visitorData.surname} checked in`, newVisitor);
  
  return { success: true, visitor: newVisitor };
};

AppState.checkoutVisitor = function(visitorId) {
  const visitor = AppState.visitors.find(v => v.id === visitorId);
  if (!visitor) {
    return { success: false, message: 'Visitor not found' };
  }
  
  visitor.status = 'checked-out';
  visitor.check_out = new Date().toISOString();
  
  // Unassign card if assigned
  if (visitor.assigned_card) {
    AppState.unassignCard(visitor.assigned_card);
    visitor.assigned_card = null;
  }
  
  // Update stats
  updateStats();
  
  // Log activity
  logActivity('VISITOR_CHECKED_OUT', `Visitor ${visitor.firstName} ${visitor.surname} checked out`, visitor);
  
  return { success: true, visitor };
};

AppState.getActiveVisitors = function() {
  return AppState.visitors.filter(v => v.status === 'active');
};

AppState.getTodayVisitors = function() {
  const today = new Date().toDateString();
  return AppState.visitors.filter(v => {
    const visitDate = new Date(v.check_in).toDateString();
    return visitDate === today;
  });
};

// ========== EMPLOYEE MANAGEMENT ==========

AppState.addEmployee = function(employeeData) {
  const employeeId = employeeData.employeeId || 'EMP' + Date.now().toString().slice(-6);
  
  const newEmployee = {
    id: employeeId,
    ...employeeData,
    badge_status: 'active',
    date_issued: new Date().toISOString(),
    last_updated: new Date().toISOString()
  };
  
  AppState.employees.push(newEmployee);
  
  // Log activity
  logActivity('EMPLOYEE_ADDED', `Employee ${employeeData.firstName} ${employeeData.surname} added`, newEmployee);
  
  return { success: true, employee: newEmployee };
};

// ========== USER MANAGEMENT ==========

AppState.addUser = function(userData) {
  // Check for duplicate username
  const exists = AppState.users.find(u => u.username === userData.username);
  if (exists) {
    return { success: false, message: 'Username already exists' };
  }
  
  const newUser = {
    id: 'USR' + Date.now().toString().slice(-6),
    ...userData,
    status: 'active',
    created_at: new Date().toISOString(),
    last_login: null
  };
  
  AppState.users.push(newUser);
  
  // Log activity
  logActivity('USER_ADDED', `User ${userData.username} created`, { username: userData.username, role: userData.role });
  
  return { success: true, user: newUser };
};

// =============================================================
// STATISTICS & UTILITIES
// =============================================================

function updateStats() {
  console.log('📈 Updating statistics...');
  
  AppState.stats = {
    totalVisitors: AppState.visitors.length,
    activeVisitors: AppState.getActiveVisitors().length,
    todayVisitors: AppState.getTodayVisitors().length,
    availableCards: AppState.getAvailableCards().length,
    blacklistedCount: AppState.blacklist.length,
    totalCards: AppState.physicalCards.length,
    inUseCards: AppState.getCardsByStatus('in-use').length,
    maintenanceCards: AppState.getCardsByStatus('maintenance').length,
    lastUpdated: new Date().toISOString()
  };
  
  // Dispatch stats updated event
  dispatchEvent('statsUpdated', { stats: AppState.stats });
}

function logActivity(type, description, data = null) {
  const activity = {
    id: 'ACT' + Date.now().toString().slice(-8),
    type: type,
    description: description,
    data: data,
    timestamp: new Date().toISOString(),
    user: AppState.currentUser?.username || 'system'
  };
  
  AppState.activityLog.unshift(activity); // Add to beginning
  
  // Keep only last 1000 activities
  if (AppState.activityLog.length > 1000) {
    AppState.activityLog = AppState.activityLog.slice(0, 1000);
  }
  
  // Dispatch activity event
  dispatchEvent('activityLogged', { activity });
  
  console.log(`📝 Activity: ${type} - ${description}`);
}

function dispatchEvent(eventName, detail = {}) {
  const event = new CustomEvent(eventName, { detail });
  document.dispatchEvent(event);
}

// =============================================================
// STORAGE MANAGEMENT
// =============================================================

function loadFromStorage() {
  try {
    console.log('💾 Loading from localStorage...');
    
    const savedState = localStorage.getItem('ntsa_app_state');
    if (savedState) {
      const parsed = JSON.parse(savedState);
      
      // Merge with current state (preserve functions)
      Object.keys(parsed).forEach(key => {
        if (key !== 'initialized') {
          AppState[key] = parsed[key];
        }
      });
      
      console.log('✅ State loaded from localStorage');
    } else {
      console.log('📝 No saved state found, using defaults');
      initializeWithDefaults();
    }
    
  } catch (error) {
    console.error('❌ Error loading from localStorage:', error);
    initializeWithDefaults();
  }
}

function saveToStorage() {
  try {
    // Don't save functions
    const stateToSave = {
      currentUser: AppState.currentUser,
      currentRole: AppState.currentRole,
      isAuthenticated: AppState.isAuthenticated,
      token: AppState.token,
      lastLogin: AppState.lastLogin,
      
      physicalCards: AppState.physicalCards,
      visitors: AppState.visitors,
      employees: AppState.employees,
      users: AppState.users,
      blacklist: AppState.blacklist,
      activityLog: AppState.activityLog.slice(0, 500), // Save only recent
      
      settings: AppState.settings,
      ui: AppState.ui,
      stats: AppState.stats
    };
    
    localStorage.setItem('ntsa_app_state', JSON.stringify(stateToSave));
    console.log('💾 State saved to localStorage');
    
  } catch (error) {
    console.error('❌ Error saving to localStorage:', error);
  }
}

function setupAutoSave() {
  // Save on page unload
  window.addEventListener('beforeunload', saveToStorage);
  
  // Auto-save every 30 seconds
  setInterval(saveToStorage, 30000);
  
  // Save on data changes
  const saveOnChange = debounce(saveToStorage, 1000);
  ['cardsUpdated', 'visitorCheckedIn', 'visitorCheckedOut', 'employeeAdded', 'userAdded'].forEach(event => {
    document.addEventListener(event, saveOnChange);
  });
}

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

// =============================================================
// DATA VALIDATION
// =============================================================

function validateDataStructures() {
  console.log('🔍 Validating data structures...');
  
  // Ensure arrays exist
  ['physicalCards', 'visitors', 'employees', 'users', 'blacklist', 'activityLog'].forEach(key => {
    if (!Array.isArray(AppState[key])) {
      console.warn(`⚠️ ${key} is not an array, initializing...`);
      AppState[key] = [];
    }
  });
  
  // Ensure objects exist
  ['settings', 'ui', 'stats'].forEach(key => {
    if (typeof AppState[key] !== 'object' || AppState[key] === null) {
      console.warn(`⚠️ ${key} is not an object, initializing...`);
      AppState[key] = {};
    }
  });
  
  // Validate card data
  AppState.physicalCards = AppState.physicalCards.filter(card => {
    if (!card.id) {
      console.warn('⚠️ Removing card without ID:', card);
      return false;
    }
    return true;
  });
  
  console.log('✅ Data validation complete');
}

function initializeWithDefaults() {
  console.log('⚙️ Initializing with default data...');
  
  // Default cards (for testing)
  AppState.physicalCards = [
    {
      id: '001',
      type: 'visitor',
      color: 'blue',
      status: 'available',
      notes: 'Primary visitor card',
      date_added: new Date().toISOString(),
      assignedTo: null,
      last_used: null,
      history: []
    },
    {
      id: '002',
      type: 'visitor',
      color: 'green',
      status: 'available',
      notes: 'Secondary visitor card',
      date_added: new Date().toISOString(),
      assignedTo: null,
      last_used: null,
      history: []
    }
  ];
  
  // Default settings
  AppState.settings = {
    autoLogoutMinutes: 60,
    maxVisitorsPerDay: 100,
    cardValidityDays: 365,
    requirePhoto: false,
    enableNotifications: true,
    language: 'en',
    timezone: 'Africa/Nairobi'
  };
  
  // Default UI state
  AppState.ui = {
    currentSection: 'dashboardSection',
    sidebarCollapsed: false,
    darkMode: false,
    notifications: []
  };
  
  // Initialize empty arrays
  AppState.visitors = [];
  AppState.employees = [];
  AppState.users = [];
  AppState.blacklist = [];
  AppState.activityLog = [];
  
  // Create default admin user
  AppState.users.push({
    id: 'USR001',
    username: 'admin',
    firstName: 'System',
    surname: 'Administrator',
    email: 'admin@ntsa.go.ke',
    role: 'admin',
    status: 'active',
    created_at: new Date().toISOString(),
    last_login: null
  });
  
  updateStats();
  console.log('✅ Default initialization complete');
}

// =============================================================
// PUBLIC API
// =============================================================

// Export functions to window
window.AppState = {
  // State
  ...AppState,
  
  // Card operations
  addCard: AppState.addCard,
  updateCardStatus: AppState.updateCardStatus,
  assignCard: AppState.assignCard,
  unassignCard: AppState.unassignCard,
  getCard: AppState.getCard,
  getCardsByStatus: AppState.getCardsByStatus,
  getAvailableCards: AppState.getAvailableCards,
  
  // Visitor operations
  addVisitor: AppState.addVisitor,
  checkoutVisitor: AppState.checkoutVisitor,
  getActiveVisitors: AppState.getActiveVisitors,
  getTodayVisitors: AppState.getTodayVisitors,
  
  // Employee operations
  addEmployee: AppState.addEmployee,
  
  // User operations
  addUser: AppState.addUser,
  
  // Utility functions
  saveToStorage: saveToStorage,
  loadFromStorage: loadFromStorage,
  updateStats: updateStats,
  logActivity: logActivity,
  
  // Reset function (for testing)
  reset: function() {
    console.warn('⚠️ Resetting AppState to defaults');
    localStorage.removeItem('ntsa_app_state');
    initializeWithDefaults();
    saveToStorage();
    location.reload();
  },
  
  // Debug function
  debug: function() {
    console.group('🔍 AppState Debug');
    console.log('📊 Statistics:', AppState.stats);
    console.log('🎴 Cards:', AppState.physicalCards.length);
    console.log('👥 Visitors:', AppState.visitors.length);
    console.log('👔 Employees:', AppState.employees.length);
    console.log('👤 Users:', AppState.users.length);
    console.log('📝 Activity Log:', AppState.activityLog.length);
    console.groupEnd();
  }
};

// =============================================================
// AUTO-INITIALIZE
// =============================================================

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeAppState);
} else {
  setTimeout(initializeAppState, 100);
}

console.log('✅ AppState module loaded');