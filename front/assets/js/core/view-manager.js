// assets/js/core/view-manager.js

const ViewManager = {
  // Role-based access configuration
  roleAccess: {
    reception: {
      sections: ['dashboardSection', 'visitorManagementSection'],
      defaultSection: 'dashboardSection'
    },
    staff: {
      sections: ['dashboardSection', 'employeeBadgeSection', 'cardManagementSection'],
      defaultSection: 'dashboardSection'
    },
    admin: {
      sections: [
        'dashboardSection',
        'visitorManagementSection',
        'employeeBadgeSection',
        'cardManagementSection',
        'userManagementSection',
        'reportsSection'
      ],
      defaultSection: 'dashboardSection'
    }
  },

  // Initialize the full app view for a role
  async initializeView(role) {
    console.log(`🔄 Initializing app view for role: ${role}`);

    if (!this.roleAccess[role]) {
      console.error('❌ Invalid role:', role);
      return;
    }

    // Ensure main app view is visible
    if (typeof SectionManager !== 'undefined') {
      SectionManager.show('mainApp');
    } else {
      console.warn('⚠️ SectionManager not loaded; cannot switch to mainApp.');
    }

    // Update sidebar visibility and allowed sections
    this.updateSidebarVisibility(role);

    // Show default section
    const defaultSection = this.roleAccess[role].defaultSection;
    await this.showSection(defaultSection);

    // Update dashboard and role-specific content
    this.updateDashboard(role);
    this.setRoleSpecificContent(role);

    console.log(`✅ View initialized successfully for role: ${role}`);
  },

  // Control sidebar menu visibility by role
  updateSidebarVisibility(role) {
    const allowedSections = this.roleAccess[role].sections;

    document.querySelectorAll('#sidebarMenu .menu-link').forEach(link => {
      const sectionId = link.dataset.section;
      const parentLi = link.closest('.menu-item');
      if (!sectionId) return;

      const isVisible = allowedSections.includes(sectionId);
      if (parentLi) parentLi.style.display = isVisible ? 'block' : 'none';
      else link.style.display = isVisible ? '' : 'none';
    });
  },

  // Switch active content section
  async showSection(sectionId) {
    const currentRole = AppState.getCurrentRole();
    if (!currentRole || !this.roleAccess[currentRole].sections.includes(sectionId)) {
      console.error('❌ Access denied to section:', sectionId);
      return;
    }

    await AppState.setCurrentSection(sectionId);

    // Hide all other content sections
    document.querySelectorAll('.content-section').forEach(section => {
      section.classList.add('hidden');
    });

    // Show selected section
    const targetSection = document.getElementById(sectionId);
    if (targetSection) {
      targetSection.classList.remove('hidden');
      this.initializeSection(sectionId);
    }
  },

  // Initialize role-specific section functions
  initializeSection(sectionId) {
    switch (sectionId) {
      case 'visitorManagementSection':
        if (typeof loadVisitorManagement === 'function') loadVisitorManagement();
        else if (typeof loadActiveVisitors === 'function') loadActiveVisitors();
        break;

      case 'employeeBadgeSection':
        if (typeof initEmployeeData === 'function') initEmployeeData();
        break;

      case 'cardManagementSection':
        if (typeof loadCards === 'function') loadCards();
        else if (typeof initCardManagement === 'function') initCardManagement();
        break;

      case 'userManagementSection':
        if (typeof initUserManagement === 'function') initUserManagement();
        break;

      case 'reportsSection':
        if (typeof initReports === 'function') initReports();
        break;

      case 'dashboardSection':
        if (typeof loadDashboard === 'function') loadDashboard();
        break;
    }
  },

  // Dashboard widgets visibility per role
  updateDashboard(role) {
    const dashboardCards = {
      reception: ['activeVisitors', 'todayVisitors', 'overdueCards', 'blacklisted'],
      staff: ['totalEmployees', 'pendingBadges', 'activeCards', 'expiredBadges'],
      admin: ['totalVisitors', 'totalEmployees', 'systemUsers', 'recentActivity']
    };

    const visibleCards = dashboardCards[role] || [];
    document.querySelectorAll('.dashboard-card').forEach(card => {
      const cardType = card.getAttribute('data-type');
      card.style.display = visibleCards.includes(cardType) ? 'block' : 'none';
    });
  },

  // Role-based content control
  setRoleSpecificContent(role) {
    // Show/hide elements with data-role-access
    document.querySelectorAll('[data-role-access]').forEach(element => {
      const allowedRoles = element.getAttribute('data-role-access').split(',');
      element.style.display = allowedRoles.includes(role) ? '' : 'none';
    });

    // Enable/disable buttons
    document.querySelectorAll('[data-role-action]').forEach(button => {
      const requiredRole = button.getAttribute('data-role-action');
      button.disabled = requiredRole !== role;
    });

    // Update header role label
    const roleLabel = document.getElementById('currentRoleLabel');
    if (roleLabel) roleLabel.textContent = `Logged in as: ${role.toUpperCase()}`;
  }
};

// Make globally available
window.ViewManager = ViewManager;

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
  console.log('✅ View Manager ready');
});
