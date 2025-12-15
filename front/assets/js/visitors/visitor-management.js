// =============================================================
//  VISITOR MANAGEMENT MODULE  —  NTSA Badge & Visitor System (Final)
// =============================================================

console.log('🚀 Loading Visitor Management Module...');

// =============================================================
//  MAIN INITIALIZER
// =============================================================
function loadVisitorManagement() {
  console.log('🔄 Loading visitor management section...');

  Promise.all([
    loadDashboard(),
    loadActiveVisitors(),
    loadBlacklist()
  ])
    .then(() => console.log('✅ Visitor management data loaded'))
    .catch(error => console.error('❌ Error loading visitor management:', error));

  initializeVisitorSearch();
  initializeQuickReturnButton();
}

// =============================================================
//  SEARCH & QUICK ACTIONS
// =============================================================
function initializeVisitorSearch() {
  const searchInput = document.getElementById('visitorSearch');
  const searchBtn = document.getElementById('searchVisitorBtn');

  if (searchBtn) searchBtn.addEventListener('click', performVisitorSearch);
  if (searchInput)
    searchInput.addEventListener('keypress', e => {
      if (e.key === 'Enter') performVisitorSearch();
    });
}

function performVisitorSearch() {
  const searchTerm = document.getElementById('visitorSearch')?.value.toLowerCase().trim();
  if (!searchTerm) return loadActiveVisitors();

  const filtered = AppState.activeVisitors.filter(
    v =>
      v.full_name.toLowerCase().includes(searchTerm) ||
      v.card_id.toString().includes(searchTerm) ||
      v.id_number?.toLowerCase().includes(searchTerm) ||
      v.phone?.includes(searchTerm)
  );

  updateVisitorsTable(filtered);
  showToast('Search', `Found ${filtered.length} visitor(s)`, 'info');
}

function initializeQuickReturnButton() {
  const quickReturnBtn = document.getElementById('quickReturnBtn');
  if (quickReturnBtn) {
    quickReturnBtn.addEventListener('click', () => {
      const modal = new bootstrap.Modal(document.getElementById('quickReturnModal'));
      modal.show();
    });
  }
}

// =============================================================
//  LOAD ACTIVE VISITORS
// =============================================================
async function loadActiveVisitors() {
  console.log('🔄 Loading active visitors...');
  try {
    if (apiClient.token) {
      const response = await apiClient.getVisitors('active');
      if (response.success) {
        AppState.activeVisitors = response.data;
        updateVisitorsTable(response.data);
        updateVisitorCounts();
        return;
      }
    }
  } catch (error) {
    console.warn('⚠️ API unavailable, using local data:', error);
  }

  updateVisitorsTable(AppState.activeVisitors);
  updateVisitorCounts();
}

function updateVisitorsTable(visitors) {
  const tableBody = document.getElementById('activeVisitorsTable');
  if (!tableBody) return console.warn('⚠️ Active visitors table not found');

  if (!visitors || visitors.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center text-muted py-4">
          <i class="fas fa-info-circle me-2"></i>No active visitors
        </td>
      </tr>`;
    return;
  }

  tableBody.innerHTML = visitors
    .map(v => {
      const expectedReturn = new Date(v.expected_return_time || Date.now() + 4 * 60 * 60 * 1000);
      const isOverdue = new Date() > expectedReturn;
      return `
        <tr>
          <td><strong>${v.card_id}</strong></td>
          <td>${v.full_name}</td>
          <td>${v.company || '-'}</td>
          <td>${v.host_name || '-'}</td>
          <td>${v.host_department || '-'}</td>
          <td>${formatTime(v.check_in_time)}</td>
          <td>${formatTime(expectedReturn.toISOString())}</td>
          <td>
            <span class="status-badge ${isOverdue ? 'status-expired' : 'status-visiting'}">
              ${isOverdue ? 'Overdue' : 'Visiting'}
            </span>
          </td>
          <td>
            <button class="btn btn-sm btn-success me-1" onclick="processVisitorReturn('${v.id}')">
              <i class="fas fa-check"></i>
            </button>
            <button class="btn btn-sm btn-outline-primary me-1" onclick="extendVisit('${v.id}')">
              <i class="fas fa-clock"></i>
            </button>
            <button class="btn btn-sm btn-outline-danger" onclick="addToBlacklistFromVisitor('${v.id}')">
              <i class="fas fa-ban"></i>
            </button>
          </td>
        </tr>`;
    })
    .join('');

  console.log(`✅ Displayed ${visitors.length} active visitors`);
}

// =============================================================
//  VISITOR CHECK-IN
// =============================================================
async function handleVisitorCheckIn() {
  console.log('🚀 Starting visitor check-in...');

  const form = document.getElementById('visitorCheckInForm');
  if (!form || !form.checkValidity()) {
    form?.reportValidity();
    return;
  }

  const selectedCardId = document.getElementById('selectedCardId')?.value;
  if (!selectedCardId) {
    showToast('Error', 'Please select a visitor card before check-in', 'error');
    return;
  }

  const formData = Object.fromEntries(new FormData(form).entries());
  formData.card_id = selectedCardId;
  formData.checked_in_by = AppState.currentUser?.id || 'USR001';

  try {
    const response = await apiClient.checkInVisitor(formData);
    if (response.success) {
      AppState.activeVisitors.push(response.data);
      AppState.updateCardStatus(selectedCardId, 'in_use');
      await Promise.all([loadDashboard(), loadActiveVisitors()]);
      showToast('Success', 'Visitor checked in successfully', 'success');

      const modal = bootstrap.Modal.getInstance(document.getElementById('checkInModal'));
      modal?.hide();
      form.reset();
    } else {
      showToast('Error', response.message || 'Check-in failed', 'error');
    }
  } catch (error) {
    console.error('❌ Check-in error:', error);
    showToast('Error', 'Server error during check-in', 'error');
  }
}

// =============================================================
//  VISITOR CHECK-OUT / RETURN
// =============================================================
async function processVisitorReturn(visitorId) {
  console.log('🔁 Processing return for visitor:', visitorId);
  if (!confirm('Confirm visitor checkout?')) return;

  try {
    const visitor = AppState.activeVisitors.find(v => v.id === visitorId);
    if (!visitor) throw new Error('Visitor not found');

    if (apiClient.token) {
      const response = await apiClient.checkOutVisitor(
        visitorId,
        AppState.currentUser?.id || 'USR001',
        'good'
      );
      if (response.success) {
        AppState.activeVisitors = AppState.activeVisitors.filter(v => v.id !== visitorId);
        AppState.updateCardStatus(response.data.card_id, 'available');
        logSystemActivity('Visitor Check-out', `Visitor ${response.data.visitor_name} checked out`);
        await Promise.all([loadDashboard(), loadActiveVisitors()]);
        showToast('Success', 'Visitor checked out successfully', 'success');
        return;
      }
    }

    AppState.activeVisitors = AppState.activeVisitors.filter(v => v.id !== visitorId);
    if (visitor.card_id) AppState.updateCardStatus(visitor.card_id, 'available');
    logSystemActivity('Visitor Check-out', `${visitor.full_name} checked out`);
    loadActiveVisitors();
    updateVisitorCounts();
    showToast('Success', 'Visitor checked out successfully', 'success');
  } catch (error) {
    console.error('❌ Return error:', error);
    showToast('Error', error.message, 'error');
  }
}

// =============================================================
//  VISIT EXTENSION & BLACKLIST
// =============================================================
async function extendVisit(visitorId) {
  const visitor = AppState.activeVisitors.find(v => v.id === visitorId);
  if (!visitor) return showToast('Error', 'Visitor not found', 'error');

  const hours = prompt(`Extend visit for ${visitor.full_name} by how many hours?`, '2');
  if (!hours || isNaN(hours) || hours <= 0) return;

  try {
    if (apiClient.token) {
      const response = await apiClient.extendVisit(visitorId, parseInt(hours));
      if (response.success) {
        logSystemActivity('Visit Extension', `Visit extended by ${hours} hours`);
        await loadActiveVisitors();
        showToast('Success', `Visit extended by ${hours} hours`, 'success');
        return;
      }
    }

    const newReturn = new Date(visitor.expected_return_time || Date.now());
    newReturn.setHours(newReturn.getHours() + parseInt(hours));
    visitor.expected_return_time = newReturn.toISOString();
    logSystemActivity('Visit Extension', `${visitor.full_name}'s visit extended by ${hours} hours`);
    loadActiveVisitors();
    showToast('Success', `Visit extended by ${hours} hours`, 'success');
  } catch (error) {
    console.error('❌ Extend visit error:', error);
    showToast('Error', 'Failed to extend visit', 'error');
  }
}

async function addToBlacklistFromVisitor(visitorId) {
  const visitor = AppState.activeVisitors.find(v => v.id === visitorId);
  if (!visitor) return showToast('Error', 'Visitor not found', 'error');
  if (!confirm(`Add ${visitor.full_name} to blacklist?`)) return;

  const reason = prompt('Reason for blacklisting:', 'misconduct');
  if (!reason) return;

  try {
    const data = {
      full_name: visitor.full_name,
      id_number: visitor.id_number,
      phone: visitor.phone,
      email: visitor.email,
      reason,
      notes: 'Added from active visitor',
      incident_date: new Date().toISOString().split('T')[0]
    };

    if (apiClient.token) {
      const response = await apiClient.addToBlacklist(data);
      if (response.success) {
        await processVisitorReturn(visitor.id);
        logSystemActivity('Blacklist Addition', `${visitor.full_name} added to blacklist`);
        showToast('Warning', `${visitor.full_name} added to blacklist and checked out`, 'warning');
        return;
      }
    }

    const newBlacklist = {
      id: Date.now(),
      ...data,
      status: 'active',
      added_by: AppState.currentUser?.id || 'USR001',
      date_added: new Date().toISOString()
    };

    AppState.blacklist.push(newBlacklist);
    await processVisitorReturn(visitor.id);
    logSystemActivity('Blacklist Addition', `${visitor.full_name} added to blacklist`);
    showToast('Warning', `${visitor.full_name} added to blacklist and checked out`, 'warning');
  } catch (error) {
    console.error('❌ Blacklist error:', error);
    showToast('Error', error.message, 'error');
  }
}

// =============================================================
//  UTILITIES
// =============================================================
function updateVisitorCounts() {
  const availableCards = AppState.physicalCards.filter(c => c.status === 'available').length;
  const todayVisitors = getTodaysVisitors().length;
  const overdueVisitors = getOverdueVisitors().length;

  const elements = {
    activeVisitorsCount: AppState.activeVisitors.length,
    todayVisitorsCount: todayVisitors,
    overdueCardsCount: overdueVisitors,
    blacklistedCount: AppState.blacklist.filter(b => b.status === 'active').length,
    availableCardsCount: availableCards
  };

  Object.entries(elements).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
  });

  console.log('📊 Visitor counts updated:', elements);
}

function getTodaysVisitors() {
  const today = new Date().toDateString();
  return AppState.visitors.filter(v => new Date(v.check_in_time).toDateString() === today);
}
<script>
// Remove ALL the JavaScript from visitor-management.html
// It's now handled by checkin.js and the separate visitor management module

// Keep ONLY this initialization:
document.addEventListener('DOMContentLoaded', function() {
  console.log('✅ Visitor management view initialized');
  
  // Attach search listeners
  const searchBtn = document.getElementById('searchVisitorBtn');
  if (searchBtn) {
    searchBtn.addEventListener('click', searchVisitors);
  }
  
  const searchInput = document.getElementById('visitorSearch');
  if (searchInput) {
    searchInput.addEventListener('keyup', function(e) {
      if (e.key === 'Enter') searchVisitors();
    });
    searchInput.addEventListener('input', searchVisitors);
  }
  
  const refreshBtn = document.getElementById('refreshVisitorsBtn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', loadActiveVisitors);
  }
});

// Search function
function searchVisitors() {
  const searchInput = document.getElementById('visitorSearch');
  if (!searchInput) return;
  
  const query = searchInput.value.toLowerCase().trim();
  
  if (!query) {
    if (typeof loadActiveVisitors === 'function') {
      loadActiveVisitors();
    }
    return;
  }
  
  console.log(`🔍 Searching for: "${query}"`);
  
  // This will be implemented in the main visitor management module
  if (typeof performVisitorSearch === 'function') {
    performVisitorSearch(query);
  }
}
</script>
function getOverdueVisitors() {
  const now = new Date();
  return AppState.activeVisitors.filter(v => {
    const expected = new Date(v.expected_return_time || Date.now() + 4 * 60 * 60 * 1000);
    return expected < now;
  });
}

// =============================================================
//  EXPORT REPORT
// =============================================================
function exportVisitorReport() {
  const data = AppState.activeVisitors.map(v => ({
    'Card Number': v.card_id,
    Name: v.full_name,
    'ID Number': v.id_number,
    Phone: v.phone,
    Host: v.host_name,
    Department: v.host_department,
    'Check In': formatDateTime(v.check_in_time),
    'Expected Return': formatDateTime(v.expected_return_time)
  }));

  if (typeof exportToCSV === 'function') {
    exportToCSV(data, `active-visitors-${new Date().toISOString().split('T')[0]}.csv`);
    showToast('Export', 'Report exported successfully', 'success');
  } else {
    showToast('Warning', 'Export function not available', 'warning');
  }
}

// =============================================================
//  DOM READY INITIALIZATION
// =============================================================
document.addEventListener('DOMContentLoaded', function () {
  console.log('🟢 Visitor management module ready');

  const exportBtn = document.getElementById('exportVisitorsBtn');
  if (exportBtn) exportBtn.addEventListener('click', exportVisitorReport);
  
  // Check-in button event listener is now handled in checkin.js
});

console.log('✅ Visitor Management Module fully loaded');
