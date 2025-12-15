// assets/js/ui/modal-manager.js

const ModalManager = {
    loadedModals: new Set(),
    
    // Modal configuration - maps sections to their required modals
    modalConfig: {
        'visitorManagement': [
            { name: 'checkin', id: 'checkInModal' },
            { name: 'blacklist', id: 'blacklistModal' },
            { name: 'quickReturn', id: 'quickReturnModal' }
        ],
        'employeeBadges': [
            { name: 'employeeBadge', id: 'employeeBadgeModal' }
        ],
        'cardManagement': [
            { name: 'addCard', id: 'addCardModal' }
        ],
        'userManagement': [
            { name: 'addUser', id: 'addUserModal' }
        ]
    },
    
    // Load a modal dynamically
    async loadModal(modalName) {
        if (this.loadedModals.has(modalName)) return;
        
        try {
            const response = await fetch(`/modals/${modalName}-modal.html`);
            const modalHtml = await response.text();
            
            // Create a container and append the modal
            const container = document.createElement('div');
            container.id = `${modalName}ModalContainer`;
            container.innerHTML = modalHtml;
            document.body.appendChild(container);
            
            // Initialize any Bootstrap modals
            const modalElement = container.querySelector('.modal');
            if (modalElement) {
                new bootstrap.Modal(modalElement);
            }
            
            this.loadedModals.add(modalName);
            console.log(`✅ Modal ${modalName} loaded successfully`);
        } catch (error) {
            console.error(`❌ Error loading modal ${modalName}:`, error);
        }
    },
    
    // Remove a modal from the DOM
    unloadModal(modalName) {
        const container = document.getElementById(`${modalName}ModalContainer`);
        if (container) {
            container.remove();
            this.loadedModals.delete(modalName);
            console.log(`✅ Modal ${modalName} unloaded`);
        }
    },
    
    // Load required modals for a section
    async loadModalsForSection(section) {
        const modalsToLoad = this.modalConfig[section] || [];
        await Promise.all(modalsToLoad.map(modal => this.loadModal(modal.name)));
        
        // Initialize any event handlers specific to the section's modals
        this.initializeModalHandlers(section);
    },
    
    // Initialize modal-specific event handlers
    initializeModalHandlers(section) {
        const modals = this.modalConfig[section] || [];
        modals.forEach(modal => {
            const modalElement = document.getElementById(modal.id);
            if (modalElement) {
                switch(modal.name) {
                    case 'checkin':
                        this.initializeCheckinModal(modalElement);
                        break;
                    case 'quickReturn':
                        this.initializeQuickReturnModal(modalElement);
                        break;
                    case 'employeeBadge':
                        this.initializeEmployeeBadgeModal(modalElement);
                        break;
                    case 'addCard':
                        this.initializeAddCardModal(modalElement);
                        break;
                    case 'addUser':
                        this.initializeAddUserModal(modalElement);
                        break;
                }
            }
        });
    },
    
    // Modal-specific initializations
    initializeCheckinModal(modal) {
        modal.addEventListener('shown.bs.modal', () => {
            // Reset form and load available cards
            const form = modal.querySelector('#visitorCheckInForm');
            if (form) form.reset();
            if (typeof loadAvailableCards === 'function') {
                loadAvailableCards();
            }
        });
    },
    
    initializeQuickReturnModal(modal) {
        modal.addEventListener('shown.bs.modal', () => {
            // Focus on card number input
            const input = modal.querySelector('#returnCardNumber');
            if (input) input.focus();
        });
    },
    
    initializeEmployeeBadgeModal(modal) {
        modal.addEventListener('shown.bs.modal', () => {
            // Initialize badge preview handlers
            const photoInput = modal.querySelector('#empPhoto');
            if (photoInput) {
                photoInput.addEventListener('change', function(e) {
                    if (typeof handlePhotoUpload === 'function') {
                        handlePhotoUpload(e);
                    }
                });
            }
        });
    },
    
    initializeAddCardModal(modal) {
        modal.addEventListener('shown.bs.modal', () => {
            // Reset form
            const form = modal.querySelector('#addCardForm');
            if (form) form.reset();
        });
    },
    
    initializeAddUserModal(modal) {
        modal.addEventListener('shown.bs.modal', () => {
            // Reset form
            const form = modal.querySelector('#addUserForm');
            if (form) form.reset();
        });
    },
    
    // Unload all modals
    unloadAllModals() {
        // Hide any visible modals first
        this.loadedModals.forEach(modalName => {
            const modalElement = document.querySelector(`#${modalName}Modal`);
            if (modalElement) {
                const bsModal = bootstrap.Modal.getInstance(modalElement);
                if (bsModal) {
                    bsModal.hide();
                }
            }
        });

        // Small delay to allow modal hide animations to complete
        setTimeout(() => {
            this.loadedModals.forEach(modalName => this.unloadModal(modalName));
            this.loadedModals.clear();
        }, 300);
    },

    // Get currently loaded modals
    getLoadedModals() {
        return Array.from(this.loadedModals);
    },

    // Check if a specific modal is loaded
    isModalLoaded(modalName) {
        return this.loadedModals.has(modalName);
    }
};

// Make ModalManager globally available
window.ModalManager = ModalManager;

// Initialize on DOMContentLoaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('✅ Modal Manager initialized');
});