// Sidebar management
function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  const mainContent = document.getElementById('mainContent');
  
  if (window.innerWidth <= 768) {
    sidebar?.classList.toggle('mobile-open');
  } else {
    sidebar?.classList.toggle('collapsed');
    mainContent?.classList.toggle('expanded');
  }
}

document.getElementById('sidebarToggle')?.addEventListener('click', toggleSidebar);
document.getElementById('sidebarToggleMobile')?.addEventListener('click', toggleSidebar);

window.addEventListener('resize', function() {
  const sidebar = document.getElementById('sidebar');
  const mainContent = document.getElementById('mainContent');
  
  if (window.innerWidth > 768) {
    sidebar?.classList.remove('mobile-open');
  }
});

console.log('✅ Sidebar module loaded');