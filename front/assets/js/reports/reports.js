// Reports generation
function loadReports() {
  document.getElementById('reportContent').innerHTML = `
    <div class="text-center text-muted py-5">
      <i class="fas fa-chart-line fa-3x mb-3"></i>
      <p>Select report parameters and click "Generate Report"</p>
    </div>
  `;
}

function generateReport() {
  const reportType = document.getElementById('reportType').value;
  const reportPeriod = document.getElementById('reportPeriod').value;
  
  const reportContent = document.getElementById('reportContent');
  reportContent.innerHTML = `
    <div class="text-center py-4">
      <div class="spinner-border text-primary me-2"></div>
      Generating ${reportType} report for ${reportPeriod}...
    </div>
  `;
  
  setTimeout(() => {
    const mockData = generateMockReport(reportType, reportPeriod);
    displayReport(mockData, reportType);
  }, 2000);
}

function generateMockReport(type, period) {
  const data = {
    visitors: {
      title: 'Visitor Activity Report',
      summary: `Total visitors in ${period}: 45`,
      details: [
        { metric: 'Total Check-ins', value: 45 },
        { metric: 'Average Duration', value: '2.3 hours' },
        { metric: 'Most Visited Dept', value: 'Operations' }
      ]
    }
  };
  return data[type] || data.visitors;
}

function displayReport(reportData, type) {
  document.getElementById('reportContent').innerHTML = `
    <div class="card">
      <div class="card-header bg-ntsa-primary text-white">
        <h5 class="mb-0">${reportData.title}</h5>
      </div>
      <div class="card-body">
        <p class="lead">${reportData.summary}</p>
        <div class="row">
          ${reportData.details.map(d => `
            <div class="col-md-4 mb-3 text-center">
              <h4 class="text-ntsa-primary">${d.value}</h4>
              <p class="text-muted">${d.metric}</p>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  `;
}

function exportReport() {
  showToast('Export', 'Report exported to downloads', 'success');
}

document.getElementById('generateReportBtn')?.addEventListener('click', generateReport);
document.getElementById('exportReportBtn')?.addEventListener('click', exportReport);

console.log('✅ Reports module loaded');