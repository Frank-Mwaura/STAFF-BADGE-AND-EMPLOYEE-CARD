// assets/js/utils/logging.js
// System Activity Logging

function logSystemActivity(action, description, entityType = 'system', entityId = null) {
  const log = {
    id: Date.now(),
    action: action,
    entity_type: entityType,
    entity_id: entityId,
    user_id: AppState.currentUser?.id || null,
    description: description,
    details: null,
    timestamp: new Date().toISOString()
  };
  
  // Add to system logs
  AppState.addSystemLog(log);
  
  // Add to recent activity
  const activity = {
    ...log,
    user: AppState.currentUser?.full_name || 'System',
    time: log.timestamp
  };
  AppState.addActivity(activity);
  
  // Log to console for debugging
  console.log(`[ACTIVITY] ${action}: ${description}`);
  
  // Optionally send to backend
  try {
    if (typeof apiClient !== 'undefined' && apiClient.token) {
      // Fire and forget - don't wait for response
      apiClient.request('logs', log, 'POST').catch(err => {
        console.warn('Failed to send log to backend:', err);
      });
    }
  } catch (error) {
    // Silently fail if logging fails
    console.warn('Logging error:', error);
  }
  
  return log;
}

function getRecentActivities(limit = 10) {
  return AppState.recentActivity.slice(0, limit);
}

function getSystemLogs(limit = 50) {
  return AppState.systemLogs.slice(0, limit);
}

function filterLogsByAction(action) {
  return AppState.systemLogs.filter(log => log.action.includes(action));
}

function filterLogsByUser(userId) {
  return AppState.systemLogs.filter(log => log.user_id === userId);
}

function filterLogsByDateRange(startDate, endDate) {
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  return AppState.systemLogs.filter(log => {
    const logDate = new Date(log.timestamp);
    return logDate >= start && logDate <= end;
  });
}

function exportLogs(format = 'json') {
  const logs = AppState.systemLogs;
  
  if (format === 'json') {
    exportToJSON(logs, `system-logs-${new Date().toISOString()}.json`);
  } else if (format === 'csv') {
    const csvData = logs.map(log => ({
      timestamp: log.timestamp,
      action: log.action,
      user: log.user_id,
      description: log.description,
      entity_type: log.entity_type,
      entity_id: log.entity_id
    }));
    exportToCSV(csvData, `system-logs-${new Date().toISOString()}.csv`);
  }
}

console.log('✅ Logging utilities loaded');