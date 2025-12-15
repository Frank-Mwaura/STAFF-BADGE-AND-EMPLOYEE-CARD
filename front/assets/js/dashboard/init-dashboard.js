// assets/js/dashboard/init-dashboard.js

const DashboardConfig = {
    // Role-specific dashboard card configurations
    cardConfigs: {
        reception: [
            {
                id: 'activeVisitors',
                title: 'Active Visitors',
                icon: 'user-clock',
                color: 'primary',
                countId: 'activeVisitorsCount'
            },
            {
                id: 'todayVisitors',
                title: "Today's Visitors",
                icon: 'calendar-day',
                color: 'success',
                countId: 'todayVisitorsCount'
            },
            {
                id: 'overdueCards',
                title: 'Overdue Returns',
                icon: 'exclamation-triangle',
                color: 'warning',
                countId: 'overdueCardsCount'
            },
            {
                id: 'blacklisted',
                title: 'Blacklisted',
                icon: 'ban',
                color: 'danger',
                countId: 'blacklistedCount'
            }
        ],
        staff: [
            {
                id: 'totalEmployees',
                title: 'Total Employees',
                icon: 'users',
                color: 'primary',
                countId: 'employeeCount'
            },
            {
                id: 'pendingBadges',
                title: 'Pending Badges',
                icon: 'id-card',
                color: 'warning',
                countId: 'pendingBadgesCount'
            },
            {
                id: 'activeCards',
                title: 'Active Cards',
                icon: 'credit-card',
                color: 'success',
                countId: 'activeCardsCount'
            },
            {
                id: 'expiredBadges',
                title: 'Expired Badges',
                icon: 'clock',
                color: 'danger',
                countId: 'expiredBadgesCount'
            }
        ],
        admin: [
            {
                id: 'totalVisitors',
                title: 'Total Visitors',
                icon: 'users',
                color: 'primary',
                countId: 'totalVisitorsCount'
            },
            {
                id: 'totalEmployees',
                title: 'Total Employees',
                icon: 'id-badge',
                color: 'success',
                countId: 'totalEmployeesCount'
            },
            {
                id: 'systemUsers',
                title: 'System Users',
                icon: 'user-shield',
                color: 'info',
                countId: 'systemUsersCount'
            },
            {
                id: 'recentActivity',
                title: 'Recent Activities',
                icon: 'history',
                color: 'warning',
                countId: 'recentActivityCount'
            }
        ]
    },

    // Generate HTML for a dashboard card
    generateCardHtml(card) {
        return `
            <div class="col-md-3 mb-4" data-type="${card.id}">
                <div class="dashboard-card ${card.color}">
                    <div class="icon">
                        <i class="fas fa-${card.icon}"></i>
                    </div>
                    <h3 id="${card.countId}">0</h3>
                    <p>${card.title}</p>
                </div>
            </div>
        `;
    },

    // Initialize dashboard based on role
    initializeDashboard(role) {
        const dashboardCards = document.getElementById('dashboardCards');
        if (!dashboardCards) {
            console.error('❌ Dashboard cards container not found');
            return;
        }

        // Get cards configuration for current role
        const cards = this.cardConfigs[role];
        if (!cards) {
            console.error('❌ No dashboard configuration found for role:', role);
            return;
        }

        // Generate and set cards HTML
        dashboardCards.innerHTML = cards.map(card => this.generateCardHtml(card)).join('');
        
        // Initialize dashboard stats
        this.loadDashboardStats(role);

        console.log(`✅ Dashboard initialized for role: ${role}`);
    },

    // Load dashboard statistics
    async loadDashboardStats(role) {
        try {
            const stats = await this.fetchDashboardStats(role);
            this.updateDashboardStats(stats);
            await this.loadRecentActivity(role);
        } catch (error) {
            console.error('❌ Error loading dashboard stats:', error);
        }
    },

    // Fetch dashboard statistics from API
    async fetchDashboardStats(role) {
        try {
            const response = await apiClient.getDashboardStats(role);
            if (response.success) {
                return response.data;
            }
            throw new Error('Failed to fetch dashboard stats');
        } catch (error) {
            console.error('❌ Error fetching dashboard stats:', error);
            // Return mock data as fallback
            return this.getMockStats(role);
        }
    },

    // Mock statistics for testing
    getMockStats(role) {
        const mockData = {
            reception: {
                activeVisitorsCount: 12,
                todayVisitorsCount: 45,
                overdueCardsCount: 3,
                blacklistedCount: 5
            },
            staff: {
                employeeCount: 250,
                pendingBadgesCount: 15,
                activeCardsCount: 200,
                expiredBadgesCount: 8
            },
            admin: {
                totalVisitorsCount: 1250,
                totalEmployeesCount: 300,
                systemUsersCount: 25,
                recentActivityCount: 150
            }
        };
        return mockData[role] || {};
    },

    // Update dashboard statistics
    updateDashboardStats(stats) {
        Object.entries(stats).forEach(([id, value]) => {
            const element = document.getElementById(id);
            if (element) {
                element.textContent = value;
            }
        });
    },

    // Load recent activity
    async loadRecentActivity(role) {
        const recentActivity = document.getElementById('recentActivity');
        if (!recentActivity) return;

        const activities = await this.fetchRecentActivity(role);
        
        if (activities.length === 0) {
            recentActivity.innerHTML = '<p class="text-muted">No recent activity</p>';
            return;
        }

        recentActivity.innerHTML = activities
            .slice(0, 10)
            .map(activity => this.generateActivityHtml(activity))
            .join('');
    },

    // Generate HTML for an activity item
    generateActivityHtml(activity) {
        return `
            <div class="d-flex justify-content-between align-items-center py-2 border-bottom">
                <div>
                    <strong>${activity.action}</strong>
                    <br>
                    <small class="text-muted">${activity.description || ''}</small>
                    ${activity.user ? `<br><small class="text-info">By: ${activity.user}</small>` : ''}
                </div>
                <small class="text-muted">${this.getTimeAgo(activity.timestamp)}</small>
            </div>
        `;
    },

    // Format timestamp to relative time
    getTimeAgo(timestamp) {
        const minutes = Math.floor((Date.now() - new Date(timestamp)) / 60000);
        if (minutes < 1) return 'Just now';
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        const days = Math.floor(hours / 24);
        return `${days}d ago`;
    },

    // Fetch recent activity from API
    async fetchRecentActivity(role) {
        try {
            const response = await apiClient.getRecentActivity(role);
            if (response.success) {
                return response.data;
            }
            return [];
        } catch (error) {
            console.error('❌ Error fetching recent activity:', error);
            return [];
        }
    }
};

// Initialize dashboard when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    // Dashboard will be initialized by ViewManager when role is set
    console.log('✅ Dashboard module loaded');
});

// Make DashboardConfig globally available
window.DashboardConfig = DashboardConfig;