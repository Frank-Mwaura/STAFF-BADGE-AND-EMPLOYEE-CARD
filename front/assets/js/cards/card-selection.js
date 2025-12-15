// =============================================================
// VISITOR MANAGEMENT MODULE - PRODUCTION READY (FIXED)
// File: assets/js/visitors/visitor-management.js
// NOTE: Check-in logic is now ONLY in checkin.js
// =============================================================

console.log('🚀 Loading Visitor Management Module (v3.0)...');

// =============================================================
// MAIN INITIALIZER
// =============================================================

function loadVisitorManagement() {
  console.log('🔄 Initializing visitor management section...');

  Promise.all([loadDashboard(), loadActiveVisitors(), loadBlacklist()])
    .then(() => console.log('✅ Visitor management data loaded'))
    .catch(error => console.error('❌ Error loading visitor management:', error));

  initializeVisitorSearch();
  initializeQuickReturnButton();
  initializeRefreshButton();
}

// =============================================================
// SEARCH & QUICK ACTIONS
// =============================================================

function initializeVisitorSearch() {
  const searchInput = document.getElementById('visitorSearch');
  const searchBtn = document.getElementById('searchVisitorBtn');

  if (searchBtn) searchBtn.addEventListener('click', performVisitorSearch);

  if (searchInput) {
    searchInput.addEventListener('keypress', e => {
      if (e.key === 'Enter') {
        e.preventDefault();
        performVisitorSearch();
      }
    });

    // Real-time search with debounce
    searchInput.addEventListener('input', debounce(performVisitorSearch, 300));
  }

  console.log('✅ Search initialized');
}

function performVisitorSearch() {
  const input = document.getElementById('visitorSearch');
  const searchTerm = input?.value.toLowerCase().trim();

  if (!searchTerm) {
    loadActiveVisitors();
    return;
  }

  console.log(`🔍 Searching for: "${searchTerm}"`);

  const filtered = AppState.activeVisitors.filter(v => {
    const fields = [
      v.full_name?.toLowerCase(),
      v.card_id?.toString(),
      v.id_number?.toLowerCase(),
      v.phone,
      v.company?.toLowerCase(),
      v.host_department?.toLowerCase()
    ];
    return fields.some(field => field && field.includes(searchTerm));
  });

  updateVisitorsTable(filtered);
  showToast('Search', `Found ${filtered.length} visitor(s)`, 'info');
}

function initializeQuickReturnButton() {
  const quickReturnBtn = document.getElementById('quickReturnBtn');
  if (quickReturnBtn) {
    quickReturnBtn.addEventListener('click', () => {
      new bootstrap.Modal(document.getElementById('quickReturnModal')).show();
    });
  }
}

function initializeRefreshButton() {
  const refreshBtn = document.getElementById('refreshVisitorsBtn');
  if (!refreshBtn) return;

  refreshBtn.addEventListener('click', async () => {
    refreshBtn.disabled = true;
    refreshBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';

    await loadActiveVisitors();

    refreshBtn.disabled = false;
    refreshBtn.innerHTML = '<i class="fas fa-sync-alt"></i>';
  });
}

// =============================================================
// LOAD ACTIVE VISITORS
// =============================================================

async function loadActiveVisitors() {
  console.log('🔄 Loading active visitors...');

  const tableBody = document.getElementById('activeVisitorsTable');
  if (!tableBody) return console.warn('⚠️ Active visitors table not found');

  // Loading placeholder
  tableBody.innerHTML = `
    <tr>
      <td colspan="9" class="text-center py-4">
        <div class="spinner-border spinner-border-sm text-primary me-2"></div>
        <span class="text-muted">Loading visitors...</span>
      </td>
    </tr>`;

  try {
    if (apiClient.token) {
      const response = await apiClient.getVisitors('active');

      if (response.success) {
        AppState.activeVisitors = response.data;
        updateVisitorsTable(response.data);
        updateVisitorCounts();
        console.log(`✅ Loaded ${response.data.length} active visitors from API`);
        return;
      }
    }
  } catch (error) {
    console.warn('⚠️ API unavailable, using local data:', error);
  }

  // Fallback
  updateVisitorsTable(AppState.activeVisitors);
  updateVisitorCounts();
}

function updateVisitorsTable(visitors) {
  const tableBody = document.getElementById('activeVisitorsTable');
  if (!tableBody) return;

  if (!visitors || visitors.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="9" class="text-center text-muted py-4">
          <i class="fas fa-info-circle me-2"></i>No active visitors at this time
        </td>
      </tr>`;
    return;
  }

  tableBody.innerHTML = visitors
    .map(v => {
      const expectedReturn = new Date(v.expected_return_time || Date.now() + 4 * 60 * 60 * 1000);
      const isOverdue = new Date() > expectedReturn;

      return `
        <tr class="${isOverdue ? 'table-warning' : ''}">
          <td><span class="badge bg-primary">${v.card_id}</span></td>
          <td class="fw-semibold">${escapeHtml(v.full_name)}</td>
          <td>${escapeHtml(v.company || '-')}</td>
          <td>${escapeHtml(v.host_name || '-')}</td>
          <td><small>${escapeHtml(v.host_department || '-')}</small></td>
          <td><small>${formatTime(v.check_in_time)}</small></td>
          <td><small>${formatTime(expectedReturn.toISOString())}</small></td>
          <td>
            <span class="badge ${isOverdue ? 'bg-danger' : 'bg-success'}">
              ${isOverdue ? 'Overdue' : 'Visiting'}
            </span>
          </td>
          <td>
            <div class="btn-group btn-group-sm">
              <button class="btn btn-outline-success" 
                      onclick="processVisitorReturn('${v.id}')"
                      title="Check Out">
                <i class="fas fa-sign-out-alt"></i>
              </button>

              <button class="btn btn-outline-primary" 
                      onclick="extendVisit('${v.id}')"
                      title="Extend Visit">
                <i class="fas fa-clock"></i>
              </button>

              <button class="btn btn-outline-danger" 
                      onclick="addToBlacklistFromVisitor('${v.id}')"
                      title="Blacklist">
                <i class="fas fa-ban"></i>
              </button>
            </div>
          </td>
        </tr>`;
    })
    .join('');

  console.log(`✅ Displayed ${visitors.length} active visitors`);
}

// =============================================================
// VISITOR RETURN / CHECK-OUT
// =============================================================

async function processVisitorReturn(visitorId) {
  console.log('🔁 Processing visitor return:', visitorId);

  const visitor = AppState.activeVisitors.find(v => v.id === visitorId);
  if (!visitor) return showToast('Error', 'Visitor not found', 'error');

  const confirmMsg = `Confirm check-out for:\n\n${visitor.full_name}\nCard: ${visitor.card_id}`;
  if (!confirm(confirmMsg)) return;

  try {
    if (apiClient.token) {
      const response = await apiClient.checkOutVisitor(
        visitorId,
        AppState.currentUser?.id || 'USR001',
        'good'
      );

      if (response.success) {
        AppState.activeVisitors = AppState.activeVisitors.filter(v => v.id !== visitorId);
        AppState.updateCardStatus(response.data.card_id, 'available');

        logSystemActivity(
          'Visitor Check-out',
          `${response.data.visitor_name} checked out - Card ${response.data.card_id} returned`
        );

        await Promise.all([loadDashboard(), loadActiveVisitors()]);
        showToast('Success', 'Visitor checked out successfully', 'success');
        return;
      }
    }

    // Local fallback
    AppState.activeVisitors = AppState.activeVisitors.filter(v => v.id !== visitorId);
    if (visitor.card_id) AppState.updateCardStatus(visitor.card_id, 'available');

    logSystemActivity('Visitor Check-out', `${visitor.full_name} checked out`);

    await loadActiveVisitors();
    updateVisitorCounts();
    showToast('Success', 'Visitor checked out successfully', 'success');

  } catch (error) {
    console.error('❌ Checkout error:', error);
    showToast('Error', error.message || 'Checkout failed', 'error');
  }
}

// =============================================================
// EXTEND VISIT
// =============================================================

async function extendVisit(visitorId) {
  const visitor = AppState.activeVisitors.find(v => v.id === visitorId);
  if (!visitor) return showToast('Error', 'Visitor not found', 'error');

  const hours = prompt(`Extend visit for ${visitor.full_name}\nEnter number of hours:`, '2');

  if (!hours || isNaN(hours) || hours <= 0) return;

  try {
    const hoursInt = parseInt(hours);

    if (apiClient.token) {
      const response = await apiClient.extendVisit(visitorId, hoursInt);

      if (response.success) {
        logSystemActivity('Visit Extension', `${visitor.full_name} extended by ${hoursInt} hours`);
        await loadActiveVisitors();
        showToast('Success', `Visit extended by ${hoursInt} hours`, 'success');
        return;
      }
    }

    // Local fallback
    const newReturn = new Date(visitor.expected_return_time || Date.now());
    newReturn.setHours(newReturn.getHours() + hoursInt);
    visitor.expected_return_time = newReturn.toISOString();

    logSystemActivity('Visit Extension', `${visitor.full_name} extended by ${hoursInt} hours`);

    await loadActiveVisitors();
    showToast('Success', `Visit extended by ${hoursInt} hours`, 'success');

  } catch (error) {
    console.error('❌ Extend visit error:', error);
    showToast('Error', 'Failed to extend visit', 'error');
  }
}

// =============================================================
// BLACKLIST MANAGEMENT
// =============================================================

async function addToBlacklistFromVisitor(visitorId) {
  const visitor = AppState.activeVisitors.find(v => v.id === visitorId);
  if (!visitor) return showToast('Error', 'Visitor not found', 'error');

  const confirmMsg = `
⚠️ Add ${visitor.full_name} to blacklist?

This will:
• Immediately check them out
• Prevent future visits
• Require admin approval to remove
`;

  if (!confirm(confirmMsg)) return;

  const reason = prompt('Reason for blacklisting:', 'Security concern');
  if (!reason) return;

  try {
    const data = {
      full_name: visitor.full_name,
      id_number: visitor.id_number,
      phone: visitor.phone,
      email: visitor.email,
      reason,
      notes: `Added from active visitor (Card: ${visitor.card_id})`,
      incident_date: new Date().toISOString().split('T')[0],
      status: 'active',
      added_by: AppState.currentUser?.id || 'USR001',
      date_added: new Date().toISOString()
    };

    if (apiClient.token) {
      const response = await apiClient.addToBlacklist(data);

      if (response.success) {
        await processVisitorReturn(visitorId);

        logSystemActivity('Blacklist Addition', `${visitor.full_name} blacklisted: ${reason}`);
        showToast('Warning', `${visitor.full_name} blacklisted and checked out`, 'warning');
        return;
      }
    }

    // Local fallback
    data.id = Date.now();
    AppState.blacklist.push(data);

    await processVisitorReturn(visitorId);

    logSystemActivity('Blacklist Addition', `${visitor.full_name} blacklisted: ${reason}`);
    showToast('Warning', `${visitor.full_name} blacklisted and checked out`, 'warning');

  } catch (error) {
    console.error('❌ Blacklist error:', error);
    showToast('Error', error.message || 'Failed to add to blacklist', 'error');
  }
}

// =============================================================
// UTILITIES
// =============================================================

function updateVisitorCounts() {
  const counts = {
    activeVisitorsCount: AppState.activeVisitors.length,
    todayVisitorsCount: getTodaysVisitors().length,
    overdueCardsCount: getOverdueVisitors().length,
    blacklistedCount: AppState.blacklist.filter(b => b.status === 'active').length,
    availableCardsCount: AppState.physicalCards.filter(c => c.status === 'available').length
  };

  Object.entries(counts).forEach(([id, value]) => {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = value;

      el.classList.add('count-update');
      setTimeout(() => el.classList.remove('count-update'), 500);
    }
  });

  console.log('📊 Visitor counts updated:', counts);
}

function getTodaysVisitors() {
  const today = new Date().toDateString();
  return AppState.visitors.filter(v => new Date(v.check_in_time).toDateString() === today);
}

function getOverdueVisitors() {
  const now = new Date();
  return AppState.activeVisitors.filter(v => {
    const expected = new Date(v.expected_return_time || Date.now() + 4 * 60 * 60 * 1000);
    return expected < now;
  });
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function debounce(func, wait) {
  let timeout;
  return function (...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

// =============================================================
// EXPORT REPORT
// =============================================================

function exportVisitorReport() {
  const data = AppState.activeVisitors.map(v => ({
    'Card Number': v.card_id,
    'Name': v.full_name,
    'ID Number': v.id_number,
    'Phone': v.phone,
    'Host': v.host_name,
    'Department': v.host_department,
    'Check In': formatDateTime(v.check_in_time),
    'Expected Return': formatDateTime(v.expected_return_time),
    'Status': new Date(v.expected_return_time) < new Date() ? 'Overdue' : 'Active'
  }));

  if (typeof exportToCSV === 'function') {
    const filename = `active-visitors-${new Date().toISOString().split('T')[0]}.csv`;
    exportToCSV(data, filename);
    showToast('Export', 'Report exported successfully', 'success');
  } else {
    console.warn('⚠️ Export function not available');
    showToast('Warning', 'Export function not available', 'warning');
  }
}

// =============================================================
// DOM READY INITIALIZATION
// =============================================================

document.addEventListener('DOMContentLoaded', function () {
  console.log('🟢 Visitor management module ready');

  const exportBtn = document.getElementById('exportVisitorsBtn');
  if (exportBtn) exportBtn.addEventListener('click', exportVisitorReport);

  // No check-in logic here → handled in checkin.js
});

console.log('✅ Visitor Management Module loaded (Check-in logic in checkin.js)');
