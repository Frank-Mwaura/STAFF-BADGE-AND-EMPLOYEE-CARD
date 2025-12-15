// assets/js/core/config.js
// Application Configuration

const AppConfig = {
  // =============================
  // 🔗 API Configuration
  // =============================
  api: {
    baseUrl: "http://127.0.0.1:3004/api",
    timeout: 30000, // 30 seconds
    retries: 3
  },

  // =============================
  // 🚦 Rate Limiting
  // =============================
  rateLimit: {
    maxRequests: 10,
    windowMs: 60000 // 1 minute
  },

  // =============================
  // 🔐 Authentication
  // =============================
  auth: {
    tokenKey: "authToken",
    sessionTimeout: 3600000 // 1 hour in milliseconds
  },

  // =============================
  // 👥 Roles and Permissions
  // =============================
  roles: {
    reception: {
      name: "Reception",
      description: "Visitor Management & Security",
      permissions: [
        "visitor_checkin",
        "visitor_checkout",
        "view_blacklist",
        "add_blacklist"
      ]
    },
    staff: {
      name: "Staff Admin",
      description: "Employee & Card Management",
      permissions: [
        "employee_badges",
        "card_management",
        "view_reception",
        "print_badges"
      ]
    },
    admin: {
      name: "System Admin",
      description: "Full System Access",
      permissions: ["all"]
    }
  },

  // =============================
  // 🧭 Menu Configurations by Role
  // =============================
  menus: {
    reception: [
      { id: "dashboardSection", icon: "fas fa-tachometer-alt", text: "Dashboard" },
      { id: "visitorManagementSection", icon: "fas fa-users", text: "Visitor Management" }
    ],
    staff: [
      { id: "dashboardSection", icon: "fas fa-tachometer-alt", text: "Dashboard" },
      { id: "employeeBadgeSection", icon: "fas fa-id-badge", text: "Employee Badges" },
      { id: "cardManagementSection", icon: "fas fa-id-card", text: "Card Management" }
    ],
    admin: [
      { id: "dashboardSection", icon: "fas fa-tachometer-alt", text: "Dashboard" },
      { id: "visitorManagementSection", icon: "fas fa-users", text: "Visitor Management" },
      { id: "employeeBadgeSection", icon: "fas fa-id-badge", text: "Employee Badges" },
      { id: "cardManagementSection", icon: "fas fa-id-card", text: "Card Management" },
      { id: "userManagementSection", icon: "fas fa-users-cog", text: "User Management" },
      { id: "reportsSection", icon: "fas fa-chart-bar", text: "Advanced Reports" }
    ]
  },

  // =============================
  // 🧾 Role Information
  // =============================
  roleInfo: {
    reception: {
      title: "Reception Portal",
      description: "Visitor Management & Security"
    },
    staff: {
      title: "Staff Admin Portal",
      description: "Employee & Card Management"
    },
    admin: {
      title: "System Admin Portal",
      description: "Full System Access"
    }
  },

  // =============================
  // ✅ Validation Rules
  // =============================
  validation: {
    firstName: {
      minLength: 2,
      maxLength: 50,
      pattern: /^[A-Za-z\s'-]+$/
    },
    secondName: {
      minLength: 2,
      maxLength: 50,
      pattern: /^[A-Za-z\s'-]+$/
    },
    lastName: {
      minLength: 2,
      maxLength: 50,
      pattern: /^[A-Za-z\s'-]+$/
    },
    idNumber: {
      minLength: 5,
      maxLength: 20,
      pattern: /^[A-Za-z0-9]+$/
    },
    phone: {
      pattern: /^[\+]?[0-9\s\-\(\)]{10,}$/,
      minLength: 10
    },
    email: {
      pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    cardId: {
      pattern: /^[A-Za-z0-9]{2,20}$/,
      minLength: 2,
      maxLength: 20
    }
  },

  // =============================
  // 🏢 Directorate Data Structure
  // =============================
  directorateData: {
    "Corporation Secretary & Legal Services Directorate": {
      departments: ["Legal Services", "DCI"],
      sections: ["Deputy Director", "TIMS Support", "ICT"]
    },
    "Motor Vehicle Registration & Licensing Directorate": {
      departments: ["Registration", "Licensing"],
      sections: [
        "Deputy Director Registration",
        "Deputy Director Licensing",
        "Transfers of Vehicles",
        "New Vehicle Registration",
        "Number Plate Collection",
        "Logbook Collection",
        "Registration Records",
        "TIMS",
        "Motorcycles Registration",
        "Compliance",
        "RSL",
        "PSV",
        "Driving License",
        "Smart DL",
        "Incharge and Discharges"
      ]
    },
    "Motor Vehicle Inspection & Safety Audits Directorate": {
      departments: ["Motor Vehicle Inspections", "Road Safety Audit"],
      sections: ["MVI", "MVI Inspections"]
    },
    "Road Safety Directorate": {
      departments: [
        "Road Safety Education & Programs",
        "Road Safety Compliance & Driver Training & Testing"
      ],
      sections: []
    },
    "Corporate Services Directorate": {
      departments: ["Finance", "HR & Admin", "ICT", "Supply Chain Management"],
      sections: [
        "Director Corporate Support Service",
        "HR and Admin",
        "Finance",
        "Strategy and Planning",
        "Deputy Director ICT",
        "TIMS Support",
        "ICT"
      ]
    },
    "Director General": {
      departments: ["DG Office"],
      sections: ["DG Office"]
    },
    "Internal Audit & Risk Assurance Directorate": {
      departments: ["Audit Office"],
      sections: ["Director Audit", "Audit Office"]
    },
    "Field Offices": {
      departments: ["Regional Office"],
      sections: ["Regional Office"]
    },
    "Chairman": {
      departments: ["Chairman's Office"],
      sections: ["Chairman's Office"]
    },
    "Corporate Affairs & Communication": {
      departments: ["Corporate Communication"],
      sections: [
        "Deputy Director",
        "Communication and Call Center",
        "Ecitizen Support",
        "Customer Care"
      ]
    }
  },

  // =============================
  // 🎨 UI Settings
  // =============================
  ui: {
    toastDuration: 5000, // milliseconds
    autoSaveInterval: 30000, // 30 seconds
    cardRefreshInterval: 5000, // 5 seconds
    maxRecentActivities: 50,
    maxSystemLogs: 100
  },

  // =============================
  // 🎯 Status Colors
  // =============================
  statusColors: {
    available: "text-success",
    "in-use": "text-danger",
    maintenance: "text-warning",
    active: "success",
    expired: "danger",
    visiting: "warning",
    blacklisted: "danger"
  },

  // =============================
  // 🧩 Status Icons
  // =============================
  statusIcons: {
    available: "fas fa-check-circle",
    "in-use": "fas fa-user",
    maintenance: "fas fa-wrench"
  },

  // =============================
  // ⚙️ Default Values
  // =============================
  defaults: {
    expectedDurationHours: 4,
    cardType: "visitor",
    employmentType: "permanent"
  }
};

// Make config globally available
window.AppConfig = AppConfig;

// Freeze config to prevent modifications
Object.freeze(AppConfig);
