// assets/js/dashboard/stats.js
// Statistics Management

function updateVisitorCounts() {
  const availableCards = AppState.physicalCards.filter(c => c.status === 'available').length;
  const inUseCards = AppState.physicalCards.filter(c => c.status === 'in-use').length;
  const maintenanceCards = AppState.physicalCards.filter(c => c.status === 'maintenance').length;
  
  const elements = [
    { id: 'availableCardsCount', value: availableCards },
    { id: 'activeVisitorsCount', value: AppState.activeVisitors.length },
    { id: 'todayVisitorsCount', value: getTodaysVisitors().length },
    { id: 'overdueCardsCount', value: getOverdueVisitors().length },
    { id: 'blacklistedCount', value: AppState.blacklist.length },
    { id: 'totalCardsCount', value: AppState.physicalCards.length },
    { id: 'inUseCardsCount', value: inUseCards },
    { id: 'maintenanceCardsCount', value: maintenanceCards }
  ];
  
  elements.forEach(el => {
    const element = document.getElementById(el.id);
    if (element) element.textContent = el.value;
  });
}

console.log('✅ Stats module loaded');