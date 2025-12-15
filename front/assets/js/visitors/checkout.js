// assets/js/visitors/checkout.js
// Visitor Checkout Management

// Process visitor return/checkout
async function processVisitorReturn(visitorId) {
  if (!confirm('Confirm visitor checkout?')) {
    return;
  }
  
  try {
    const response = await apiClient.checkOutVisitor(
      visitorId, 
      AppState.currentUser?.id || 'USR001', 
      'good'
    );
    
    if (response.success) {
      // Remove from active visitors
      AppState.removeVisitorFromActive(visitorId);
      
      // Update card status
      if (response.data.card_id) {
        AppState.updateCardStatus(response.data.card_id, 'available');
      }
      
      // Log activity
      logSystemActivity(
        'Visitor Check-out', 
        `Visitor ${response.data.visitor_name} checked out`
      );
      
      // Update displays
      await Promise.all([
        loadDashboard(),
        loadActiveVisitors(),
        loadCards()
      ]);
      
      showToast('Success', 'Visitor checked out successfully', 'success');
    } else {
      throw new Error(response.message || 'Checkout failed');
    }
  } catch (error) {
    console.error('Error processing return:', error);
    showToast('Error', error.message, 'error');
  }
}

// Extend visitor visit
async function extendVisit(visitorId) {
  const hours = prompt('Extend visit by how many hours?', '2');
  
  if (!hours || isNaN(hours)) {
    return;
  }
  
  try {
    const response = await apiClient.extendVisit(visitorId, parseInt(hours));
    
    if (response.success) {
      logSystemActivity('Visit Extension', `Visit extended by ${hours} hours`);
      await loadActiveVisitors();
      showToast('Success', `Visit extended by ${hours} hours`, 'success');
    } else {
      throw new Error(response.message || 'Failed to extend visit');
    }
  } catch (error) {
    console.error('Error extending visit:', error);
    showToast('Error', 'Failed to extend visit', 'error');
  }
}

// Add visitor to blacklist from active visit
async function addToBlacklistFromVisitor(visitorId) {
  const visitor = AppState.activeVisitors.find(v => v.id === visitorId);
  
  if (!visitor) {
    showToast('Error', 'Visitor not found', 'error');
    return;
  }
  
  if (!confirm(`Add ${visitor.full_name} to blacklist?`)) {
    return;
  }
  
  const reason = prompt('Reason for blacklisting:', 'misconduct');
  
  if (!reason) {
    return;
  }
  
  try {
    const blacklistData = {
      full_name: visitor.full_name,
      id_number: visitor.id_number,
      phone: visitor.phone,
      email: visitor.email,
      reason: reason,
      notes: 'Added from active visitor',
      incident_date: new Date().toISOString().split('T')[0]
    };
    
    const response = await apiClient.addToBlacklist(blacklistData);
    
    if (response.success) {
      // Force checkout the visitor
      await processVisitorReturn(visitor.id);
      
      logSystemActivity(
        'Blacklist Addition', 
        `${visitor.full_name} added to blacklist from active visit`
      );
      
      showToast('Warning', `${visitor.full_name} added to blacklist and checked out`, 'warning');
    } else {
      throw new Error(response.message || 'Failed to add to blacklist');
    }
  } catch (error) {
    console.error('Error adding to blacklist:', error);
    showToast('Error', error.message, 'error');
  }
}

console.log('✅ Checkout module loaded');