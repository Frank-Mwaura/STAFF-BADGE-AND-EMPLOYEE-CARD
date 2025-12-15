// assets/js/core/config-directorate.js
// Directorate configuration updated per user mapping (Nov 2025)

const DirectorateConfig = {
  // Departments grouped by directorate
  departments: {
    "Corporation Secretary & Legal Services Directorate": [
      "Legal Services"
    ],
    "Motor Vehicle Registration & Licensing Directorate": [
      "Registration",
      "Licensing"
    ],
    "Motor Vehicle Inspection & Safety Audits Directorate": [
      "Motor Vehicle Inspections",
      "MVI Safety Audit"
    ],
    "Road Safety Directorate": [
      "Road Safety Education & Programs",
      "Road Safety Compliance & Driver Training & Testing"
    ],
    "Corporate Services Directorate": [
      "Corporate Research Strategy & Planning",
      "Finance",
      "Hr & Admin",
      "ICT",
      "Supply Chain Management",
      "DCI",
      "Corporates affairs and communication"
    ],
    "Director General": [
      "Director General",
      "Regional office"
    ],
    "Internal Audit & Risk Assurance Directorate": [
      "Audit office"
    ],
    "Chairman": [
      "Chairman"
    ]
  },

  // Sections for each department
  sections: {
    "Legal Services": [
      "Deputy director Legal",
      "Legal services office"
    ],

    "Registration": [
      "Transfers of Vehicles",
      "New Vehicle Registration",
      "No Plate collection",
      "Logbook collection",
      "Registration Records",
      "Motorcycles Registration",
      "Incharge and discharges"
    ],

    "Licensing": [
      "Compliance",
      "RSl",
      "PSV",
      "Driving license",
      "Smart DL"
    ],

    "Motor Vehicle Inspections": [
      "Deputy Director MVI",
      "MVI office"
    ],

    "MVI Safety Audit": [
      "Deputy Director MVI audit",
      "MVI audit office"
    ],

    "Road Safety Education & Programs": [
      "Deputy Director RS",
      "Education and Programs office"
    ],

    "Road Safety Compliance & Driver Training & Testing": [
      "Deputy Director DTU",
      "DTU office",
      "DTU support"
    ],

    "Corporate Research Strategy & Planning": [
      "Corporate Research Office"
    ],

    "Finance": [
      "Deputy director Finance",
      "Finance office"
    ],

    "Hr & Admin": [
      "Deputy Director HRDM",
      "Security Office",
      "Hr office",
      "Admin office",
      "Transport office"
    ],

    "ICT": [
      "Deputy director ICT",
      "Itims Technical support",
      "ICT office"
    ],

    "Supply Chain Management": [
      "Deputy director Procurement",
      "Procurement office",
      "Tender submissions",
      "Payments and invoices"
    ],

    "DCI": [
      "Deputy Director Investigation Unit",
      "Investigation office Unit"
    ],

    "Corporates affairs and communication": [
      "Deputy director Corporates affairs and communication",
      "Communication call center",
      "Customer care office",
      "Itims support issues"
    ],

    "Director General": [
      "DG's Office",
      "Field office"
    ],

    "Chairman": [
      "Chairmans office",
      "field office"
    ],

    "Audit office": [
      "Deputy director Audit",
      "Audit office"
    ],

    "Regional office": [
      "Field Offices"
    ]
  },

  // Directorates -> available floors (strings kept as provided)
  floors: {
    "Corporation Secretary & Legal Services Directorate": ["9th floor"],
    "Motor Vehicle Registration & Licensing Directorate": ["8th floor", "Ground floor"],
    "Motor Vehicle Inspection & Safety Audits Directorate": ["Likoni Road"],
    "Road Safety Directorate": ["8th floor", "Likoni Road"],
    "Corporate Services Directorate": ["9th floor", "8th floor", "Likoni Road"],
    "Director General": ["9th floor"],
    "Internal Audit & Risk Assurance Directorate": ["8th floor"],
    "Chairman": ["9th floor"]
  },

  // Department -> floors
  departmentFloors: {
    "Legal Services": ["9th floor"],
    "Registration": ["8th floor", "Ground floor"],
    "Licensing": ["8th floor", "Ground floor"],
    "Motor Vehicle Inspections": ["Likoni Road"],
    "MVI Safety Audit": ["Likoni Road"],
    "Road Safety Education & Programs": ["8th floor"],
    "Road Safety Compliance & Driver Training & Testing": ["8th floor", "Likoni Road"],
    "Corporate Research Strategy & Planning": ["9th floor"],
    "Finance": ["9th floor"],
    "Hr & Admin": ["8th floor"],
    "ICT": ["8th floor", "Likoni Road"],
    "Supply Chain Management": ["8th floor"],
    "DCI": ["8th floor"],
    "Corporates affairs and communication": ["9th floor"],
    "Director General": ["9th floor"],
    "Chairman": ["9th floor"],
    "Audit office": ["8th floor"],
    "Regional office": ["9th floor"]
  },

  // accessor helpers
  getDepartments(directorate) {
    return this.departments[directorate] || [];
  },

  getSections(department) {
    return this.sections[department] || [];
  },

  getFloorsForDirectorate(directorate) {
    return this.floors[directorate] || [];
  },

  getFloorsForDepartment(department) {
    return this.departmentFloors[department] || [];
  }
};

// Make globally available
if (typeof window !== 'undefined') {
  window.DirectorateConfig = DirectorateConfig;
}

console.log('✅ Directorate configuration loaded successfully (updated)');