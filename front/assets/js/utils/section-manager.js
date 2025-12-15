// Section Manager Utility
window.SectionManager = {
    sections: ['roleSelectionPage', 'loginPage', 'mainApp'],
    
    hideAll: function() {
        console.log('🔄 Hiding all sections');
        this.sections.forEach(sectionId => {
            const section = document.getElementById(sectionId);
            if (section) {
                section.classList.add('hidden');
            }
        });
    },
    
    show: function(sectionId) {
        console.log(`🔄 Showing section: ${sectionId}`);
        this.hideAll();
        const section = document.getElementById(sectionId);
        if (section) {
            section.classList.remove('hidden');
            return true;
        }
        console.error(`❌ Section not found: ${sectionId}`);
        return false;
    }
};