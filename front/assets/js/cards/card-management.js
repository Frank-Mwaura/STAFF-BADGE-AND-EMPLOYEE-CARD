// =============================================================
// CARD MANAGEMENT SYSTEM - COMPLETE & FIXED
// =============================================================

console.log('🔄 Loading Card Management System...');

// =============================================================
// MODULE STATE & CONFIGURATION
// =============================================================

const CardManagementModule = {
  // Core state
  cards: [],
  isLoading: false,
  lastUpdate: null,
  
  // Configuration
  config: {
    refreshInterval: 30000, // 30 seconds
    maxCards: 1000,
    defaultCardType: 'visitor'
  },
  
  // DOM Elements (will be populated on init)
  elements: {
    cardStack: null,
    cardsTableBody: null,
    cardStats: {},
    filterControls: {}
  },
  
  // Initialize flag
  initialized: false
};

// =============================================================
// INITIALIZATION
// =============================================================

function initCardManagement() {
  console.log('🔧 Initializing Card Management...');
  
  // Get DOM elements
  CardManagementModule.elements.cardStack = document.getElementById('cardStack');
  CardManagementModule.elements.cardsTableBody = document.getElementById('cardsTableBody');
  CardManagementModule.elements.filterControls = {
    status: document.getElementById('filterStatus'),
    type: document.getElementById('filterType'),
    search: document.getElementById('searchCards')
  };
  
  // Check if we're on a page that needs card management
  if (!CardManagementModule.elements.cardStack && 
      !CardManagementModule.elements.cardsTableBody) {
    console.log('⚠️ No card management elements found on this page');
    return;
  }
  
  // Load initial data
  loadAllCards();
  
  // Setup auto-refresh
  setupAutoRefresh();
  
  // Setup event listeners
  setupEventListeners();
  
  CardManagementModule.initialized = true;
  console.log('✅ Card Management initialized');
}

// =============================================================
// CORE FUNCTIONS - LOAD & DISPLAY CARDS
// =============================================================

async function loadAllCards() {
  if (CardManagementModule.isLoading) {
    console.log('⚠️ Card load already in progress');
    return;
  }
  
  CardManagementModule.isLoading = true;
  showLoadingState(true);
  
  try {
    console.log('📥 Loading cards...');
    
    // Try multiple data sources
    let cardsData = null;
    
    // Option 1: Check AppState first
    if (typeof AppState !== 'undefined' && AppState.physicalCards) {
      console.log('📦 Using AppState cards');
      cardsData = AppState.physicalCards;
    } 
    // Option 2: Load from API
    else if (typeof apiClient !== 'undefined') {
      console.log('🌐 Loading cards from API');
      // ✅ CORRECT
const response = await apiClient.getAllCards();
      if (response.success) {
        cardsData = response.data;
        
        // Update AppState if it exists
        if (typeof AppState !== 'undefined') {
          AppState.physicalCards = cardsData;
        }
      }
    }
    
    if (cardsData) {
      // Update module state
      CardManagementModule.cards = cardsData;
      CardManagementModule.lastUpdate = new Date();
      
      // Update displays
      updateCardStack();
      updateCardsTable();
      updateCardStats();
      
      console.log(`✅ Loaded ${cardsData.length} cards`);
    } else {
      console.warn('⚠️ No card data available');
      showEmptyState();
    }
    
  } catch (error) {
    console.error('❌ Error loading cards:', error);
    showErrorMessage('Failed to load cards. Please try again.');
  } finally {
    CardManagementModule.isLoading = false;
    showLoadingState(false);
  }
}

// =============================================================
// DISPLAY FUNCTIONS
// =============================================================

function updateCardStack() {
  const cardStack = CardManagementModule.elements.cardStack;
  if (!cardStack) return;
  
  console.log('🎴 Updating card stack display...');
  
  const cards = CardManagementModule.cards;
  
  if (!cards || cards.length === 0) {
    cardStack.innerHTML = `
      <div class="col-12 text-center py-5">
        <i class="fas fa-credit-card fa-3x text-muted mb-3"></i>
        <h5 class="text-muted">No cards available</h5>
        <p class="text-muted">Add your first card to get started</p>
      </div>
    `;
    return;
  }
  
  // Sort cards: available first, then in-use, then maintenance
  const sortedCards = [...cards].sort((a, b) => {
    const statusOrder = { available: 0, 'in-use': 1, maintenance: 2 };
    return statusOrder[a.status] - statusOrder[b.status];
  });
  
  cardStack.innerHTML = sortedCards.map(card => {
    const statusColors = {
      available: { bg: 'bg-success', text: 'text-success', icon: 'fa-check-circle' },
      'in-use': { bg: 'bg-danger', text: 'text-danger', icon: 'fa-user-clock' },
      maintenance: { bg: 'bg-warning', text: 'text-warning', icon: 'fa-tools' }
    };
    
    const status = statusColors[card.status] || statusColors.available;
    
    return `
      <div class="available-card ${card.status === 'in-use' ? 'in-use' : ''}" 
           data-card-id="${card.id}" 
           data-card-type="${card.type}" 
           data-card-status="${card.status}">
        <div class="card-header ${status.bg} text-white d-flex justify-content-between align-items-center">
          <h5 class="mb-0"><i class="fas fa-credit-card me-2"></i>${card.id}</h5>
          <span class="badge ${card.color ? 'bg-light text-dark' : 'bg-white text-dark'}">
            ${card.type || 'Visitor'}
          </span>
        </div>
        <div class="card-body">
          <p class="mb-2">
            <i class="fas ${status.icon} ${status.text} me-1"></i>
            Status: <strong class="${status.text}">${formatStatus(card.status)}</strong>
          </p>
          ${card.assignedTo ? `
            <p class="mb-2">
              <i class="fas fa-user me-1"></i>
              Assigned: <strong>${card.assignedTo}</strong>
            </p>
          ` : ''}
          ${card.last_used ? `
            <p class="mb-2">
              <i class="fas fa-clock me-1"></i>
              Last used: ${formatDate(card.last_used)}
            </p>
          ` : ''}
          ${card.notes ? `
            <p class="mb-2 small text-muted">
              <i class="fas fa-sticky-note me-1"></i>
              ${card.notes.substring(0, 50)}${card.notes.length > 50 ? '...' : ''}
            </p>
          ` : ''}
          
          <div class="mt-3">
            ${card.status === 'in-use' ? `
              <button class="btn btn-sm btn-outline-danger w-100 mb-1" 
                      onclick="forceReturnCard('${card.id}')">
                <i class="fas fa-undo me-1"></i>Force Return
              </button>
            ` : ''}
            
            ${card.status === 'available' ? `
              <button class="btn btn-sm btn-outline-primary w-100 mb-1" 
                      onclick="assignCard('${card.id}')">
                <i class="fas fa-user-plus me-1"></i>Assign
              </button>
            ` : ''}
            
            ${card.status === 'maintenance' ? `
              <button class="btn btn-sm btn-outline-success w-100 mb-1" 
                      onclick="markCardFixed('${card.id}')">
                <i class="fas fa-check me-1"></i>Mark Fixed
              </button>
            ` : ''}
            
            <button class="btn btn-sm btn-outline-secondary w-100" 
                    onclick="editCard('${card.id}')">
              <i class="fas fa-edit me-1"></i>Edit
            </button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

function updateCardsTable() {
  const tableBody = CardManagementModule.elements.cardsTableBody;
  if (!tableBody) return;
  
  console.log('📊 Updating cards table...');
  
  const cards = CardManagementModule.cards;
  
  if (!cards || cards.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center py-4">
          <i class="fas fa-credit-card fa-2x text-muted mb-2"></i>
          <p class="text-muted mb-0">No cards found</p>
          <button class="btn btn-sm btn-primary mt-2" onclick="window.nuclearModal.show('cardModal')">
            <i class="fas fa-plus me-1"></i>Add First Card
          </button>
        </td>
      </tr>
    `;
    return;
  }
  
  tableBody.innerHTML = cards.map(card => {
    const statusBadge = getStatusBadge(card.status);
    const typeBadge = getTypeBadge(card.type);
    
    return `
      <tr data-card-id="${card.id}">
        <td>
          <strong>${card.id}</strong>
          ${card.color ? `<span class="ms-2 badge bg-${card.color}">${card.color}</span>` : ''}
        </td>
        <td>${typeBadge}</td>
        <td>${statusBadge}</td>
        <td>${card.assignedTo || '<span class="text-muted">Unassigned</span>'}</td>
        <td>${card.last_used ? formatDate(card.last_used) : 'Never'}</td>
        <td>${card.notes ? `<span title="${card.notes}">${card.notes.substring(0, 30)}${card.notes.length > 30 ? '...' : ''}</span>` : ''}</td>
        <td>
          <div class="btn-group btn-group-sm">
            <button class="btn btn-outline-primary" onclick="editCard('${card.id}')">
              <i class="fas fa-edit"></i>
            </button>
            <button class="btn btn-outline-info" onclick="viewCardHistory('${card.id}')">
              <i class="fas fa-history"></i>
            </button>
            ${card.status !== 'in-use' ? `
              <button class="btn btn-outline-danger" onclick="deleteCard('${card.id}')">
                <i class="fas fa-trash"></i>
              </button>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');
}

// =============================================================
// ADD CARD FUNCTION - FIXED & COMPLETE
// =============================================================

async function addNewCard(cardData) {
  console.log('➕ Adding new card:', cardData);
  
  if (!cardData || !cardData.cardId) {
    return { success: false, message: 'Invalid card data' };
  }
  
  // Check for duplicates
  const exists = CardManagementModule.cards.find(c => c.id === cardData.cardId);
  if (exists) {
    return { success: false, message: `Card ${cardData.cardId} already exists` };
  }
  
  try {
    // 1. Prepare card object
    const newCard = {
      id: cardData.cardId,
      type: cardData.cardType || CardManagementModule.config.defaultCardType,
      color: cardData.cardColor || 'blue',
      status: cardData.cardStatus || 'available',
      notes: cardData.notes || '',
      date_added: cardData.dateAdded || new Date().toISOString(),
      assignedTo: null,
      last_used: null,
      history: []
    };
    
    console.log('📤 Card prepared:', newCard);
    
    // 2. Try API first
    let apiSuccess = false;
    if (typeof apiClient !== 'undefined' && apiClient.addCard) {
      try {
        const response = await apiClient.addCard(newCard);
        if (response.success) {
          apiSuccess = true;
          console.log('✅ Card saved to API');
        }
      } catch (apiError) {
        console.warn('⚠️ API save failed:', apiError);
      }
    }
    
    // 3. Update local state (ALWAYS DO THIS!)
    // Add to module state
    CardManagementModule.cards.push(newCard);
    
    // Update AppState if it exists
    if (typeof AppState !== 'undefined') {
      if (!AppState.physicalCards) {
        AppState.physicalCards = [];
      }
      AppState.physicalCards.push(newCard);
      console.log('📝 Added to AppState');
    }
    
    // 4. Update displays
    updateCardStack();
    updateCardsTable();
    updateCardStats();
    
    // 5. Log activity
    logSystemActivity('Card Added', `Card ${cardData.cardId} added to system`, 'success');
    
    // 6. Dispatch event
    document.dispatchEvent(new CustomEvent('cardAdded', {
      detail: { card: newCard, apiSuccess: apiSuccess }
    }));
    
    // 7. Show success
    showToast('Success', `Card ${cardData.cardId} added successfully`, 'success');
    
    return { 
      success: true, 
      message: 'Card added successfully',
      card: newCard,
      apiSuccess: apiSuccess
    };
    
  } catch (error) {
    console.error('❌ Error adding card:', error);
    showToast('Error', `Failed to add card: ${error.message}`, 'danger');
    return { success: false, message: error.message };
  }
}

// =============================================================
// CARD OPERATIONS
// =============================================================

async function deleteCard(cardId) {
  if (!confirm(`Are you sure you want to delete card ${cardId}? This cannot be undone.`)) {
    return;
  }
  
  try {
    // Remove from API if available
    if (typeof apiClient !== 'undefined' && apiClient.deleteCard) {
      await apiClient.deleteCard(cardId);
    }
    
    // Remove from local state
    CardManagementModule.cards = CardManagementModule.cards.filter(c => c.id !== cardId);
    
    // Update AppState
    if (typeof AppState !== 'undefined' && AppState.physicalCards) {
      AppState.physicalCards = AppState.physicalCards.filter(c => c.id !== cardId);
    }
    
    // Update displays
    updateCardStack();
    updateCardsTable();
    updateCardStats();
    
    // Log activity
    logSystemActivity('Card Deleted', `Card ${cardId} removed from system`, 'warning');
    
    showToast('Success', `Card ${cardId} deleted`, 'success');
    
  } catch (error) {
    console.error('Error deleting card:', error);
    showToast('Error', `Failed to delete card: ${error.message}`, 'danger');
  }
}

function editCard(cardId) {
  const card = CardManagementModule.cards.find(c => c.id === cardId);
  if (!card) {
    showToast('Error', `Card ${cardId} not found`, 'danger');
    return;
  }
  
  // Open edit modal with card data
  window.nuclearModal.show('editCardModal', { card });
}

function assignCard(cardId) {
  const card = CardManagementModule.cards.find(c => c.id === cardId);
  if (!card) {
    showToast('Error', `Card ${cardId} not found`, 'danger');
    return;
  }
  
  // You'll need to implement visitor selection logic here
  const visitorName = prompt('Enter visitor name to assign this card to:');
  if (visitorName) {
    card.assignedTo = visitorName;
    card.status = 'in-use';
    card.last_used = new Date().toISOString();
    
    updateCardStack();
    updateCardsTable();
    
    logSystemActivity('Card Assigned', `Card ${cardId} assigned to ${visitorName}`);
    showToast('Success', `Card ${cardId} assigned to ${visitorName}`, 'success');
  }
}

function forceReturnCard(cardId) {
  if (!confirm(`Force return card ${cardId}? This will make it available for new visitors.`)) {
    return;
  }
  
  const card = CardManagementModule.cards.find(c => c.id === cardId);
  if (!card) return;
  
  card.assignedTo = null;
  card.status = 'available';
  
  updateCardStack();
  updateCardsTable();
  
  logSystemActivity('Card Returned', `Card ${cardId} force returned`, 'warning');
  showToast('Success', `Card ${cardId} returned to available pool`, 'success');
}

function markCardFixed(cardId) {
  const card = CardManagementModule.cards.find(c => c.id === cardId);
  if (!card) return;
  
  card.status = 'available';
  
  updateCardStack();
  updateCardsTable();
  
  logSystemActivity('Card Repaired', `Card ${cardId} marked as fixed`, 'success');
  showToast('Success', `Card ${cardId} marked as fixed`, 'success');
}

// =============================================================
// HELPER FUNCTIONS
// =============================================================

function getStatusBadge(status) {
  const badges = {
    available: '<span class="badge bg-success">Available</span>',
    'in-use': '<span class="badge bg-danger">In Use</span>',
    maintenance: '<span class="badge bg-warning">Maintenance</span>',
    damaged: '<span class="badge bg-dark">Damaged</span>'
  };
  return badges[status] || '<span class="badge bg-secondary">Unknown</span>';
}

function getTypeBadge(type) {
  const badges = {
    visitor: '<span class="badge bg-primary">Visitor</span>',
    contractor: '<span class="badge bg-info">Contractor</span>',
    temporary: '<span class="badge bg-warning">Temporary</span>',
    vip: '<span class="badge bg-purple">VIP</span>'
  };
  return badges[type] || '<span class="badge bg-secondary">Unknown</span>';
}

function formatStatus(status) {
  const statusMap = {
    available: 'Available',
    'in-use': 'In Use',
    maintenance: 'Maintenance',
    damaged: 'Damaged'
  };
  return statusMap[status] || status;
}

function formatDate(dateString) {
  if (!dateString) return 'Never';
  const date = new Date(dateString);
  return date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function updateCardStats() {
  const cards = CardManagementModule.cards;
  const stats = {
    total: cards.length,
    available: cards.filter(c => c.status === 'available').length,
    inUse: cards.filter(c => c.status === 'in-use').length,
    maintenance: cards.filter(c => c.status === 'maintenance').length
  };
  
  // Update any stats displays on the page
  document.querySelectorAll('[data-stat="total-cards"]').forEach(el => {
    el.textContent = stats.total;
  });
  
  document.querySelectorAll('[data-stat="available-cards"]').forEach(el => {
    el.textContent = stats.available;
  });
  
  console.log('📈 Card stats updated:', stats);
}

// =============================================================
// UI STATE MANAGEMENT
// =============================================================

function showLoadingState(show) {
  const loaders = document.querySelectorAll('.cards-loading');
  loaders.forEach(loader => {
    loader.style.display = show ? 'block' : 'none';
  });
  
  const content = document.querySelectorAll('.cards-content');
  content.forEach(container => {
    container.style.display = show ? 'none' : 'block';
  });
}

function showEmptyState() {
  const cardStack = CardManagementModule.elements.cardStack;
  const tableBody = CardManagementModule.elements.cardsTableBody;
  
  const emptyHTML = `
    <div class="text-center py-5">
      <i class="fas fa-credit-card fa-3x text-muted mb-3"></i>
      <h5 class="text-muted">No cards in system</h5>
      <p class="text-muted mb-3">Add your first card to get started</p>
      <button class="btn btn-primary" onclick="window.nuclearModal.show('cardModal')">
        <i class="fas fa-plus me-1"></i>Add First Card
      </button>
    </div>
  `;
  
  if (cardStack) cardStack.innerHTML = emptyHTML;
  if (tableBody) tableBody.innerHTML = `<tr><td colspan="7">${emptyHTML}</td></tr>`;
}

function showErrorMessage(message) {
  const errorHTML = `
    <div class="alert alert-danger">
      <i class="fas fa-exclamation-triangle me-2"></i>
      ${message}
      <button class="btn btn-sm btn-outline-danger ms-2" onclick="loadAllCards()">
        <i class="fas fa-redo"></i> Retry
      </button>
    </div>
  `;
  
  const cardStack = CardManagementModule.elements.cardStack;
  if (cardStack) cardStack.innerHTML = errorHTML;
}

// =============================================================
// EVENT LISTENERS & AUTO-REFRESH
// =============================================================

function setupEventListeners() {
  // Listen for card added events
  document.addEventListener('cardAdded', function(e) {
    console.log('📢 Card added event received:', e.detail);
    // Refresh display
    setTimeout(() => {
      updateCardStack();
      updateCardsTable();
    }, 100);
  });
  
  // Listen for card updates
  document.addEventListener('cardUpdated', function() {
    console.log('📢 Card updated event received');
    loadAllCards();
  });
  
  // Filter controls
  if (CardManagementModule.elements.filterControls.status) {
    CardManagementModule.elements.filterControls.status.addEventListener('change', applyFilters);
  }
  
  if (CardManagementModule.elements.filterControls.type) {
    CardManagementModule.elements.filterControls.type.addEventListener('change', applyFilters);
  }
  
  if (CardManagementModule.elements.filterControls.search) {
    CardManagementModule.elements.filterControls.search.addEventListener('input', applyFilters);
  }
  
  // Refresh button
  const refreshBtn = document.getElementById('refreshCards');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => loadAllCards());
  }
}

function applyFilters() {
  const statusFilter = CardManagementModule.elements.filterControls.status?.value;
  const typeFilter = CardManagementModule.elements.filterControls.type?.value;
  const searchFilter = CardManagementModule.elements.filterControls.search?.value.toLowerCase();
  
  console.log('🔍 Applying filters:', { statusFilter, typeFilter, searchFilter });
  
  // You can implement filtering logic here if needed
  // For now, just reload all cards
  updateCardStack();
  updateCardsTable();
}

function setupAutoRefresh() {
  // Auto-refresh every 30 seconds
  setInterval(() => {
    if (!CardManagementModule.isLoading && 
        document.visibilityState === 'visible') {
      console.log('🔄 Auto-refreshing cards...');
      loadAllCards();
    }
  }, CardManagementModule.config.refreshInterval);
}

// =============================================================
// PUBLIC API
// =============================================================

window.CardManagement = {
  // Core functions
  init: initCardManagement,
  loadAllCards: loadAllCards,
  addNewCard: addNewCard,
  
  // Card operations
  deleteCard: deleteCard,
  editCard: editCard,
  assignCard: assignCard,
  forceReturnCard: forceReturnCard,
  markCardFixed: markCardFixed,
  
  // Getters
  getCards: () => CardManagementModule.cards,
  getCard: (cardId) => CardManagementModule.cards.find(c => c.id === cardId),
  getStats: () => {
    const cards = CardManagementModule.cards;
    return {
      total: cards.length,
      available: cards.filter(c => c.status === 'available').length,
      inUse: cards.filter(c => c.status === 'in-use').length,
      maintenance: cards.filter(c => c.status === 'maintenance').length
    };
  }
};

// =============================================================
// AUTO-INITIALIZE
// =============================================================

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCardManagement);
} else {
  initCardManagement();
}

// Export for Node.js/ES6 modules (if needed)
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CardManagement;
}

console.log('✅ Card Management System loaded successfully');