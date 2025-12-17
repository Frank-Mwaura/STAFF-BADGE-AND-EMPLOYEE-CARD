// ============================================================================
// VISITOR CHECK-IN MODULE - COMPLETE FINAL PRODUCTION VERSION
// ✅ All features integrated - Enhanced parallel checks + duplicate prevention
// Version: 2.0 - December 2024
// ============================================================================
console.log("🚀 Loading Enhanced Check-in Module (Complete Final Version)...");

// ========================== CRITICAL: API CLIENT VALIDATION ==========================
if (typeof apiClient === 'undefined') {
  console.error('❌ CRITICAL ERROR: apiClient is not defined!');
  console.error('   Fix: Ensure api-client.js loads BEFORE checkin.js in your HTML');
  
  alert('System Error: Core API module not loaded.\n\nPlease refresh the page.\n\nIf error persists, check that api-client.js is loaded first.');
  
  // Emergency fallback apiClient
  window.apiClient = {
   baseURL: 'http://127.0.0.1:3004',
    
    async request(endpoint, options = {}) {
      const url = endpoint.startsWith('http') ? endpoint : `${this.baseURL}${endpoint}`;
      const token = localStorage.getItem('authToken') || localStorage.getItem('token');
      
      const config = {
        method: options.method || 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` }),
          ...options.headers
        }
      };
      
      if (options.body) {
        config.body = JSON.stringify(options.body);
      }
      
      const response = await fetch(url, config);
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.message || `Request failed with status ${response.status}`);
      }
      
      return data;
    },
    
    async getAvailableCards() {
      return this.request('/api/cards/available');
    },
    
    async checkInVisitor(visitorData) {
      return this.request('/api/visitors/checkin', {
        method: 'POST',
        body: visitorData
      });
    }
  };
  
  console.warn('⚠️ Emergency apiClient created - Limited functionality');
} else {
  console.log('✅ apiClient loaded successfully');
}

// ========================== TOAST FALLBACK ==========================
if (typeof showToast === 'undefined') {
  window.showToast = function(title, message, type) {
    console.log(`[${type.toUpperCase()}] ${title}: ${message}`);
    alert(`${title}\n\n${message}`);
  };
  console.warn('⚠️ showToast not found - Using alert fallback');
}

// ========================== CONFIGURATION ==========================
const CONFIG = {
  // Database endpoints
  ENABLE_BLACKLIST_CHECK: true,
  ENABLE_PREVIOUS_VISIT_CHECK: true,
  ENABLE_EXTERNAL_API: true,
  
  // External API - Use backend proxy to avoid CORS
  EXTERNAL_API_URL: '/api/test',
  EXTERNAL_API_TIMEOUT: 10000,
  
  // Behavior
  SILENT_FAIL: false,
  AUTO_FALLBACK_TO_MANUAL: true,
};

// ========================== INITIALIZATION ==========================
function initializeCheckin() {
  console.log("🔧 Initializing check-in functionality...");

  // Validate required elements
  if (!validateRequiredElements()) {
    console.error('❌ Initialization failed - missing required elements');
    return;
  }

  const form = document.getElementById("visitorCheckInForm");
  if (form) form.addEventListener("submit", handleVisitorCheckIn);

  const fetchBtn = document.getElementById("fetchVisitorBtn");
  if (fetchBtn) {
    fetchBtn.addEventListener("click", fetchVisitorData);
    console.log("✅ Fetch button listener attached");
  }

  const idInput = document.getElementById("visitorIdNumber");
  const phoneInput = document.getElementById("visitorMobile");
  
  if (CONFIG.ENABLE_BLACKLIST_CHECK) {
    if (idInput) idInput.addEventListener("blur", checkBlacklist);
    if (phoneInput) phoneInput.addEventListener("blur", checkBlacklist);
  }

  const directorateSelect = document.getElementById("directorate");
  if (directorateSelect) {
    directorateSelect.addEventListener("change", handleDirectorateChange);
  }

  console.log("✅ Check-in initialization complete");
  console.log("📋 Configuration:", {
    blacklistCheck: CONFIG.ENABLE_BLACKLIST_CHECK,
    previousVisitCheck: CONFIG.ENABLE_PREVIOUS_VISIT_CHECK,
    externalAPI: CONFIG.ENABLE_EXTERNAL_API
  });
}

// ========================== ELEMENT VALIDATION ==========================
function validateRequiredElements() {
  const required = [
    'visitorCheckInForm',
    'fetchVisitorBtn',
    'visitorIdNumber',
    'firstName',
    'lastName',
    'visitorMobile',
    'availableCards'
  ];
  
  const missing = required.filter(id => !document.getElementById(id));
  
  if (missing.length > 0) {
    console.error('❌ Missing required elements:', missing);
    return false;
  }
  
  // Check for hidden inputs (create if missing)
  ensureHiddenInputs();
  
  console.log('✅ All required elements validated');
  return true;
}

function ensureHiddenInputs() {
  const hiddenInputs = [
    { id: 'selectedCardNumber', name: 'selectedCardNumber' },
    { id: 'selectedCardDbId', name: 'selectedCardDbId' },
    { id: 'blacklistOverride', name: 'blacklistOverride', value: 'false' }
  ];
  
  const form = document.getElementById('visitorCheckInForm');
  if (!form) return;
  
  hiddenInputs.forEach(({ id, name, value }) => {
    if (!document.getElementById(id)) {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.id = id;
      input.name = name;
      if (value) input.value = value;
      form.appendChild(input);
      console.log(`✅ Created missing hidden input: ${id}`);
    }
  });
}

// ========================== DIRECTORATE DATA ==========================
const directorateData = {
  "Corporation Secretary & Legal Services Directorate": {
    departments: ["Legal Services", "DCI"],
    sections: ["Deputy Director", "TIMS Support", "ICT"],
  },
  "Motor Vehicle Registration & Licensing Directorate": {
    departments: ["Registration", "Licensing"],
    sections: [
      "New Vehicle Registration",
      "Transfers of Vehicles",
      "Logbook Collection",
      "RSL",
      "PSV",
    ],
  },
  "Motor Vehicle Inspection & Safety Audits Directorate": {
    departments: ["Motor Vehicle Inspections", "Road Safety Audit"],
    sections: ["MVI", "MVI Inspections"],
  },
  "Road Safety Directorate": {
    departments: [
      "Road Safety Education & Programs",
      "Road Safety Compliance & Driver Training & Testing",
    ],
    sections: [],
  },
  "Corporate Services Directorate": {
    departments: ["Finance", "HR & Admin", "ICT", "Supply Chain Management"],
    sections: [
      "Director Corporate Support Service",
      "HR and Admin",
      "Finance",
      "ICT",
    ],
  },
  "Director General": {
    departments: ["DG Office"],
    sections: ["DG Office"],
  },
  "Internal Audit & Risk Assurance Directorate": {
    departments: ["Audit Office"],
    sections: ["Director Audit", "Audit Office"],
  },
  Chairman: {
    departments: ["Chairman's Office"],
    sections: ["Chairman's Office"],
  },
  "Corporate Affairs & Communication": {
    departments: ["Corporate Communication"],
    sections: [
      "Deputy Director",
      "Communication and Call Center",
      "Customer Care",
    ],
  },
};

function handleDirectorateChange() {
  const directorate = this.value;
  const deptSelect = document.getElementById("department");
  const sectionSelect = document.getElementById("section");

  if (deptSelect) {
    deptSelect.innerHTML = '<option value="">Select Department</option>';
  }
  if (sectionSelect) {
    sectionSelect.innerHTML = '<option value="">Select Section</option>';
  }

  if (directorateData[directorate]) {
    if (deptSelect) {
      directorateData[directorate].departments.forEach((dept) => {
        const opt = document.createElement("option");
        opt.value = dept;
        opt.textContent = dept;
        deptSelect.appendChild(opt);
      });
    }
    if (sectionSelect) {
      directorateData[directorate].sections.forEach((sec) => {
        const opt = document.createElement("option");
        opt.value = sec;
        opt.textContent = sec;
        sectionSelect.appendChild(opt);
      });
    }
  }
}

// ========================== ENHANCED PARALLEL FETCH WITH DUPLICATE PREVENTION ==========================
async function fetchVisitorData() {
  console.log("🔍 Fetch button clicked - Starting ENHANCED PARALLEL checks");

  const idTypeSelect = document.getElementById("idType");
  const idNumberInput = document.getElementById("visitorIdNumber");

  if (!idTypeSelect || !idNumberInput) {
    console.error("❌ Required form elements not found");
    showToast("Error", "Form elements not properly loaded", "error");
    return;
  }

  const idType = idTypeSelect.value.trim();
  const idNumber = idNumberInput.value.trim();

  if (!idType) {
    showToast("Error", "Please select an ID Type first", "error");
    idTypeSelect.focus();
    return;
  }

  if (!idNumber) {
    showToast("Error", "Please enter an ID Number", "error");
    idNumberInput.focus();
    return;
  }

  const btn = document.getElementById("fetchVisitorBtn");
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Checking...';
  btn.disabled = true;

  try {
    console.log(`📡 Starting ENHANCED PARALLEL checks for ID: ${idNumber}`);
    
    const startTime = performance.now();

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      controller.abort();
      console.warn(`⏱️ Request timeout after ${CONFIG.EXTERNAL_API_TIMEOUT}ms`);
    }, CONFIG.EXTERNAL_API_TIMEOUT);

    // Execute all 4 API calls at the same time
    const [blacklistResult, activeVisitorResult, previousVisitResult, externalAPIResult] = await Promise.allSettled([
      CONFIG.ENABLE_BLACKLIST_CHECK 
        ? checkBlacklistByIdNumber(idNumber) 
        : Promise.resolve({ isBlacklisted: false, data: null }),
      
      checkActiveVisitorByIdNumber(idNumber),
      
      CONFIG.ENABLE_PREVIOUS_VISIT_CHECK 
        ? checkPreviousVisit(idNumber) 
        : Promise.resolve({ hasPreviousVisit: false, data: null }),
      
      CONFIG.ENABLE_EXTERNAL_API && CONFIG.EXTERNAL_API_URL
        ? fetchFromExternalAPI(idNumber, idType, controller)
        : Promise.resolve({ success: false, error: 'External API disabled' })
    ]);

    clearTimeout(timeoutId);
    
    const duration = (performance.now() - startTime).toFixed(2);
    console.log(`✅ All parallel checks complete in ${duration}ms`);
    console.log('   Blacklist:', blacklistResult.status);
    console.log('   Active Visitor:', activeVisitorResult.status);
    console.log('   Previous Visit:', previousVisitResult.status);
    console.log('   External API:', externalAPIResult.status);

    // PRIORITY 1: CHECK BLACKLIST
    if (blacklistResult.status === 'fulfilled' && blacklistResult.value.isBlacklisted) {
      console.warn("⚠️ BLACKLISTED VISITOR DETECTED!");
      displayBlacklistWarning(blacklistResult.value.data);
      showToast(
        "Blacklisted",
        `${blacklistResult.value.data.full_name} is blacklisted. Entry blocked.`,
        "error"
      );
      return;
    }

    console.log("✅ Step 1: Not blacklisted");

    // PRIORITY 2: CHECK ACTIVE VISITOR
    if (activeVisitorResult.status === 'fulfilled' && activeVisitorResult.value.isActive) {
      console.warn("⚠️ DUPLICATE CHECK-IN DETECTED!");
      const activeVisitor = activeVisitorResult.value.data;
      
      displayDuplicateCheckInWarning(activeVisitor);
      showToast(
        "Already Checked In",
        `${activeVisitor.full_name} is currently checked in. Cannot check in twice.`,
        "error"
      );
      return;
    }

    console.log("✅ Step 2: No active check-in found");

    // PRIORITY 3: CHECK PREVIOUS VISIT
    if (previousVisitResult.status === 'fulfilled' && previousVisitResult.value.hasPreviousVisit) {
      console.log("📋 Previous visit found - Auto-filling data");
      populateFormFromPreviousVisit(previousVisitResult.value.data);
      displayPreviousVisitInfo(previousVisitResult.value.data);
      showToast(
        "Welcome Back",
        `${previousVisitResult.value.data.firstName || previousVisitResult.value.data.first_name} - Previous visit found ✅`,
        "info"
      );
      return;
    }

    console.log("✅ Step 3: No previous visit");

    // PRIORITY 4: CHECK EXTERNAL API
    if (externalAPIResult.status === 'fulfilled' && externalAPIResult.value.success) {
      console.log("✅ Step 4: External data fetched");
      
      const apiData = externalAPIResult.value.data;
      const fullNameRaw = apiData.taxpayer_name || apiData.full_name || apiData.name || "";
      const fullName = fullNameRaw.split(" ").filter(Boolean);

      document.getElementById("firstName").value = fullName[0] || "";
      document.getElementById("secondName").value = fullName[1] || "";
      
      document.getElementById("lastName").value =
  fullName.slice(2).join(" ") || "";

      document.getElementById("lastName").value = fullName[lastNameIndex] || "";

      document.getElementById("visitorMobile").value =
        apiData.mobile || apiData.phone || apiData.phone_number || "";

      displayNewVisitorBadge();
      showToast("Success", "Visitor details fetched successfully ✅", "success");
      
      console.log("✅ All checks completed - Form populated from external API");
      return;
    }

    // FALLBACK: MANUAL ENTRY
    console.log("📝 No data found - Manual entry required");
    
    document.getElementById("firstName").value = "";
    document.getElementById("secondName").value = "";
    document.getElementById("lastName").value = "";
    document.getElementById("visitorMobile").value = "";

    showToast("Info", "Please enter visitor details manually.", "info");
    document.getElementById("firstName").focus();

  } catch (error) {
    console.error("⚠️ Parallel check error:", error);

    if (CONFIG.AUTO_FALLBACK_TO_MANUAL) {
      console.log("📝 Auto-fallback enabled - Clearing form for manual entry");
      
      document.getElementById("firstName").value = "";
      document.getElementById("secondName").value = "";
      document.getElementById("lastName").value = "";
      document.getElementById("visitorMobile").value = "";

      const errorType = error.name === 'AbortError' ? 'Request timeout' : 'Lookup failed';
      showToast("Manual Entry Required", `${errorType}. Please enter visitor details manually.`, "info");
      document.getElementById("firstName").focus();
    }

  } finally {
    btn.innerHTML = originalHtml;
    btn.disabled = false;
  }
}

// ========================== ✅ NEW: CHECK BLACKLIST BY ID NUMBER ==========================
async function checkBlacklistByIdNumber(idNumber) {
  if (!CONFIG.ENABLE_BLACKLIST_CHECK) {
    return { isBlacklisted: false, data: null };
  }

  try {
    const res = await fetch("/api/blacklist");
    
    if (!res.ok) {
      if (res.status === 404) {
        console.warn("⚠️ Blacklist endpoint not found (404) - Check disabled");
        CONFIG.ENABLE_BLACKLIST_CHECK = false;
        return { isBlacklisted: false, data: null };
      }
      throw new Error(`HTTP ${res.status}`);
    }
    
    const data = await res.json();
    const blacklistArray = Array.isArray(data) ? data : (data.data || []);

    const match = blacklistArray.find(person => 
      person.status === "active" && person.id_number === idNumber
    );

    return {
      isBlacklisted: !!match,
      data: match || null
    };

  } catch (err) {
    console.warn("⚠️ Blacklist check failed:", err.message);
    return {
      isBlacklisted: false,
      data: null,
      error: err.message
    };
  }
}

// ========================== ✅ NEW: CHECK ACTIVE VISITOR ==========================
async function checkActiveVisitorByIdNumber(idNumber) {
  try {
    console.log(`🔍 Checking if ID ${idNumber} is currently checked in...`);
    
    const res = await fetch(`/api/visitors?status=active`);
    
    if (!res.ok) {
      if (res.status === 404) {
        console.warn("⚠️ Active visitors endpoint not found");
        return { isActive: false, data: null };
      }
      throw new Error(`HTTP ${res.status}`);
    }
    
    const data = await res.json();
    const activeVisitors = Array.isArray(data) ? data : (data.data || []);

    const match = activeVisitors.find(visitor => 
      visitor.id_number === idNumber && 
      (visitor.status === "active" || visitor.status === "checked_in")
    );

    if (match) {
      console.warn(`⚠️ ID ${idNumber} is ALREADY checked in!`);
      return {
        isActive: true,
        data: {
          id: match.id,
          full_name: `${match.first_name} ${match.second_name || ''} ${match.surname}`.trim(),
          id_number: match.id_number,
          card_number: match.card_number,
          check_in_time: match.check_in_time,
          host_department: match.host_department,
          visit_floor: match.visit_floor
        }
      };
    }

    console.log(`✅ ID ${idNumber} is NOT currently checked in`);
    return { isActive: false, data: null };

  } catch (err) {
    console.warn("⚠️ Active visitor check failed:", err.message);
    return {
      isActive: false,
      data: null,
      error: err.message
    };
  }
}

// ========================== ✅ NEW: CHECK PREVIOUS VISIT ==========================
async function checkPreviousVisit(idNumber) {
  if (!CONFIG.ENABLE_PREVIOUS_VISIT_CHECK) {
    return { hasPreviousVisit: false, data: null };
  }

  try {
    console.log(`Checking previous visits for: ${idNumber}`);
    
    const res = await fetch(`/api/visitors/history/${idNumber}`);
    
    if (!res.ok) {
      if (res.status === 404) {
        console.log("📝 No previous visits found");
        return { hasPreviousVisit: false, data: null };
      }
      throw new Error(`HTTP ${res.status}`);
    }
    
    const data = await res.json();
    
    let visits = [];
    if (Array.isArray(data)) {
      visits = data;
    } else if (data && Array.isArray(data.data)) {
      visits = data.data;
    } else if (data && data.success && Array.isArray(data.data)) {
      visits = data.data;
    }
    
    if (visits.length > 0) {
      console.log(`✅ Found ${visits.length} previous visit(s)`);
      return {
        hasPreviousVisit: true,
        data: visits[0],
        visitCount: visits.length
      };
    }
    
    return { hasPreviousVisit: false, data: null };

  } catch (err) {
    console.warn("⚠️ Previous visit check failed:", err.message);
    return {
      hasPreviousVisit: false,
      data: null,
      error: err.message
    };
  }
}

// ========================== ✅ NEW: FETCH FROM EXTERNAL API ==========================
async function fetchFromExternalAPI(idNumber, idType, controller) {
  if (!CONFIG.ENABLE_EXTERNAL_API || !CONFIG.EXTERNAL_API_URL) {
    return { success: false, error: 'External API disabled' };
  }

  try {
    const apiUrl = `${CONFIG.EXTERNAL_API_URL}?taxpayer_id=${encodeURIComponent(idNumber)}&taxpayer_type=${encodeURIComponent(idType)}`;
    
    console.log(`🔗 Calling external API: ${apiUrl}`);

    const response = await fetch(apiUrl, {
      signal: controller.signal,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json'
      }
    });

    if (!response.ok) {
      return { 
        success: false, 
        error: `API returned ${response.status}` 
      };
    }

    const data = await response.json();
    const apiData = data.data || data;

    if (!apiData || (!apiData.taxpayer_name && !apiData.full_name && !apiData.name)) {
      return { success: false, error: 'Empty data' };
    }

    console.log("✅ External API returned data");
    return { success: true, data: apiData };

  } catch (error) {
    if (error.name === 'AbortError') {
      return { success: false, error: 'timeout' };
    }
    return { success: false, error: error.message };
  }
}

// ========================== ✅ NEW: DISPLAY DUPLICATE CHECK-IN WARNING ==========================
function displayDuplicateCheckInWarning(activeVisitor) {
  const alertBox = document.getElementById("blacklistCheck");
  if (!alertBox) return;

  alertBox.classList.remove("hidden");
  alertBox.innerHTML = `
    <div class="alert alert-warning">
      <h6><i class="fas fa-exclamation-circle me-1"></i>⚠️ ALREADY CHECKED IN</h6>
      <p><strong>${activeVisitor.full_name}</strong> is currently checked in.</p>
      <div class="mt-2">
        <p class="mb-1"><strong>ID Number:</strong> ${activeVisitor.id_number}</p>
        <p class="mb-1"><strong>Card Number:</strong> ${activeVisitor.card_number || 'N/A'}</p>
        <p class="mb-1"><strong>Check-in Time:</strong> ${new Date(activeVisitor.check_in_time).toLocaleString()}</p>
        <p class="mb-1"><strong>Department:</strong> ${activeVisitor.host_department || 'N/A'}</p>
        <p class="mb-1"><strong>Floor:</strong> ${activeVisitor.visit_floor || 'N/A'}</p>
      </div>
      <div class="alert alert-danger mt-3">
        <i class="fas fa-ban me-1"></i>
        <strong>Cannot check in:</strong> This person must check out first before checking in again.
      </div>
      <div class="d-flex gap-2 mt-3">
        <button class="btn btn-sm btn-secondary" onclick="clearVisitorForm()">
          <i class="fas fa-times me-1"></i>Clear Form
        </button>
      </div>
    </div>`;
  
  console.log("⚠️ Duplicate check-in warning displayed");
}

// ========================== ✅ NEW: GET CARDS IN USE ==========================
async function getCardsInUse() {
  try {
    const res = await fetch(`/api/visitors?status=active`);
    
    if (!res.ok) {
      return [];
    }
    
    const data = await res.json();
    const activeVisitors = Array.isArray(data) ? data : (data.data || []);

    const cardsInUse = activeVisitors
      .map(visitor => visitor.card_number)
      .filter(Boolean);

    console.log(`📋 Cards currently in use: ${cardsInUse.length}`, cardsInUse);
    
    return cardsInUse;

  } catch (err) {
    console.warn("⚠️ Failed to get cards in use:", err.message);
    return [];
  }
}

// ========================== DISPLAY FUNCTIONS ==========================
function displayBlacklistWarning(blacklistData) {
  const alertBox = document.getElementById("blacklistCheck");
  if (!alertBox) return;

  alertBox.classList.remove("hidden");
  alertBox.innerHTML = `
    <div class="alert alert-danger">
      <h6><i class="fas fa-exclamation-triangle me-1"></i>⚠️ BLACKLISTED VISITOR</h6>
      <p><strong>${blacklistData.full_name || 'Unknown'}</strong> is currently blacklisted.</p>
      <p><strong>ID Number:</strong> ${blacklistData.id_number || 'N/A'}</p>
      <p><strong>Reason:</strong> ${(blacklistData.reason || 'Unknown').replace(/_/g, " ")}</p>
      ${blacklistData.notes ? `<p><strong>Notes:</strong> ${blacklistData.notes}</p>` : ""}
      ${blacklistData.blacklisted_date || blacklistData.date_added ? 
        `<p><strong>Blacklisted On:</strong> ${new Date(blacklistData.blacklisted_date || blacklistData.date_added).toLocaleDateString()}</p>` : ""}
      <div class="d-flex gap-2 mt-3">
        <button class="btn btn-sm btn-danger" onclick="blockEntry()">
          <i class="fas fa-ban me-1"></i>Block Entry
        </button>
        <button class="btn btn-sm btn-warning" onclick="proceedAnyway()">
          <i class="fas fa-exclamation me-1"></i>Proceed with Override
        </button>
        <button class="btn btn-sm btn-secondary" onclick="clearVisitorForm()">
          <i class="fas fa-times me-1"></i>Clear Form
        </button>
      </div>
    </div>`;
  
  console.log("⚠️ Blacklist warning displayed");
}

function displayPreviousVisitInfo(visitData) {
  const container = document.getElementById("previousVisitInfo") || 
                    document.getElementById("blacklistCheck");
  
  if (!container) return;

  let infoBox = document.getElementById("previousVisitInfo");
  if (!infoBox) {
    infoBox = document.createElement("div");
    infoBox.id = "previousVisitInfo";
    infoBox.className = "mb-3";
    container.parentNode.insertBefore(infoBox, container.nextSibling);
  }

  infoBox.classList.remove("hidden");
  
  const lastVisitDate = visitData.check_in_time || visitData.checkInTime
    ? new Date(visitData.check_in_time || visitData.checkInTime).toLocaleDateString() 
    : "Unknown";
  
  const lastDepartment = visitData.directorate || visitData.department || "N/A";
  const firstName = visitData.firstName || visitData.first_name || "";
  const lastName = visitData.surname || visitData.last_name || "";

  infoBox.innerHTML = `
    <div class="alert alert-info">
      <h6><i class="fas fa-history me-1"></i>🔄 RETURNING VISITOR</h6>
      <p><strong>${firstName} ${lastName}</strong> has visited before.</p>
      <div class="row mt-2">
        <div class="col-md-6">
          <p class="mb-1"><strong>Last Visit:</strong> ${lastVisitDate}</p>
          <p class="mb-1"><strong>Last Department:</strong> ${lastDepartment}</p>
        </div>
        <div class="col-md-6">
          <p class="mb-1"><strong>Phone:</strong> ${visitData.phone || "N/A"}</p>
          <p class="mb-1"><strong>Company:</strong> ${visitData.company || "N/A"}</p>
        </div>
      </div>
      <p class="mt-2 mb-0 text-muted small">
        <i class="fas fa-info-circle me-1"></i>
        Form auto-filled with previous visit data. You can modify as needed.
      </p>
    </div>`;
  
  console.log("📋 Previous visit info displayed");
}

function displayNewVisitorBadge() {
  let badgeBox = document.getElementById("previousVisitInfo");
  
  if (!badgeBox) {
    const container = document.getElementById("blacklistCheck");
    if (container) {
      badgeBox = document.createElement("div");
      badgeBox.id = "previousVisitInfo";
      badgeBox.className = "mb-3";
      container.parentNode.insertBefore(badgeBox, container.nextSibling);
    } else {
      return;
    }
  }

  badgeBox.classList.remove("hidden");
  badgeBox.innerHTML = `
    <div class="alert alert-success">
      <h6><i class="fas fa-user-plus me-1"></i>✨ NEW VISITOR</h6>
      <p class="mb-0">This is a first-time visitor. Please verify all information carefully.</p>
    </div>`;
}

// ========================== POPULATE FORM ==========================
function populateFormFromPreviousVisit(visitData) {
  console.log("📝 Auto-filling form from previous visit:", visitData);

  const firstName = visitData.firstName || visitData.first_name || "";
  const secondName = visitData.secondName || visitData.second_name || "";
  const surname = visitData.surname || visitData.last_name || "";
  const phone = visitData.phone || visitData.mobile || "";
  const email = visitData.email || "";
  const company = visitData.company || "";

  if (firstName) document.getElementById("firstName").value = firstName;
  if (secondName) document.getElementById("secondName").value = secondName;
  if (surname) document.getElementById("lastName").value = surname;
  if (phone) document.getElementById("visitorMobile").value = phone;
  
  const emailField = document.getElementById("visitorEmail");
  if (emailField && email) emailField.value = email;
  
  const companyField = document.getElementById("visitorCompany");
  if (companyField && company) companyField.value = company;

  if (visitData.directorate) {
    const directorateField = document.getElementById("directorate");
    if (directorateField) {
      directorateField.value = visitData.directorate;
      directorateField.dispatchEvent(new Event('change'));
    }
  }

  if (visitData.department) {
    setTimeout(() => {
      const departmentField = document.getElementById("department");
      if (departmentField) departmentField.value = visitData.department;
    }, 100);
  }

  console.log("✅ Form auto-filled from previous visit");
}

// ========================== BLACKLIST CHECK (BLUR) ==========================
async function checkBlacklist() {
  if (!CONFIG.ENABLE_BLACKLIST_CHECK) return;

  const idNumber = document.getElementById("visitorIdNumber")?.value.trim();
  const phoneRaw = document.getElementById("visitorMobile")?.value.trim();
  
  if (!idNumber && !phoneRaw) return;

  const phone = phoneRaw ? phoneRaw.replace(/\D/g, "") : "";
  const alertBox = document.getElementById("blacklistCheck");
  
  if (!alertBox) return;

  alertBox.classList.remove("hidden");
  alertBox.innerHTML = `<div class="alert alert-info">
    <i class="fas fa-spinner fa-spin me-1"></i> Checking blacklist...
  </div>`;

  try {
    const res = await fetch("/api/blacklist");
    if (!res.ok) {
      if (res.status === 404) {
        alertBox.classList.add("hidden");
        return;
      }
      throw new Error(`HTTP ${res.status}`);
    }
    
    const data = await res.json();
    const blacklistArray = Array.isArray(data) ? data : (data.data || []);

    const match = blacklistArray.find(person => 
      person.status === "active" &&
      (person.id_number === idNumber || 
       (person.phone || "").replace(/\D/g, "") === phone)
    );

    if (match) {
      displayBlacklistWarning(match);
    } else {
      alertBox.innerHTML = `<div class="alert alert-success">
        <i class="fas fa-check me-1"></i> Visitor is not blacklisted.
      </div>`;
      console.log("✅ No blacklist match found");
    }

  } catch (err) {
    console.warn("⚠️ Blacklist check error:", err.message);
    alertBox.classList.add("hidden");
  }
}

// ========================== BLACKLIST ACTIONS ==========================
function blockEntry() {
  showToast("Blocked", "Entry has been blocked for security reasons", "error");
  clearVisitorForm();
}

function proceedAnyway() {
  const alertBox = document.getElementById("blacklistCheck");
  if (alertBox) {
    const warningDiv = alertBox.querySelector('.alert-danger');
    if (warningDiv) {
      warningDiv.classList.remove('alert-danger');
      warningDiv.classList.add('alert-warning');
      
      const header = warningDiv.querySelector('h6');
      if (header) {
        header.innerHTML = '<i class="fas fa-unlock me-1"></i>⚠️ OVERRIDE GRANTED';
      }
      
      const overrideNotice = document.createElement('p');
      overrideNotice.className = 'mt-2 mb-0 fw-bold text-danger';
      overrideNotice.innerHTML = '<i class="fas fa-shield-alt me-1"></i>Security override activated. Check-in will be logged as blacklist override.';
      warningDiv.appendChild(overrideNotice);
    }
  }

  let overrideInput = document.getElementById("blacklistOverride");
  if (!overrideInput) {
    overrideInput = document.createElement("input");
    overrideInput.type = "hidden";
    overrideInput.id = "blacklistOverride";
    overrideInput.name = "blacklistOverride";
    document.getElementById("visitorCheckInForm").appendChild(overrideInput);
  }
  overrideInput.value = "true";

  showToast("Override", "Proceeding with blacklisted visitor - ensure proper authorization", "warning");
  console.log("⚠️ Admin override: Proceeding with blacklisted visitor");
}

function clearVisitorForm() {
  const form = document.getElementById("visitorCheckInForm");
  if (form) form.reset();

  const alertBox = document.getElementById("blacklistCheck");
  if (alertBox) alertBox.classList.add("hidden");

  const previousVisitBox = document.getElementById("previousVisitInfo");
  if (previousVisitBox) previousVisitBox.classList.add("hidden");

  const selectedCardNumber = document.getElementById("selectedCardNumber");
  const selectedCardDbId = document.getElementById("selectedCardDbId");
  const blacklistOverride = document.getElementById("blacklistOverride");
  
  if (selectedCardNumber) selectedCardNumber.value = "";
  if (selectedCardDbId) selectedCardDbId.value = "";
  if (blacklistOverride) blacklistOverride.value = "";

  document.querySelectorAll(".visitor-card-box").forEach((box) => {
    box.classList.remove("selected-card");
  });

  console.log("🧹 Form cleared completely");
}

// ========================== ✅ ENHANCED: LOAD AVAILABLE CARDS WITH DUPLICATE PREVENTION ==========================
async function loadAvailableCards() {
  const container = document.getElementById("availableCards");
  const errorDiv = document.getElementById("cardSelectionError");
  const errorText = document.getElementById("cardErrorText");
  const noCardsDiv = document.getElementById("noAvailableCards");

  if (!container) {
    console.error("❌ availableCards container not found");
    return;
  }

  container.innerHTML = `
    <div class="text-center py-4">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-2 text-muted">Loading available cards...</p>
    </div>
  `;
  
  if (errorDiv) errorDiv.classList.add("d-none");
  if (noCardsDiv) noCardsDiv.classList.add("d-none");

  const selectedCardNumber = document.getElementById("selectedCardNumber");
  const selectedCardDbId = document.getElementById("selectedCardDbId");
  if (selectedCardNumber) selectedCardNumber.value = "";
  if (selectedCardDbId) selectedCardDbId.value = "";

  document.querySelectorAll(".visitor-card-box").forEach((box) => {
    box.classList.remove("selected-card");
  });

  try {
    console.log("📡 Calling apiClient.getAvailableCards()...");

    const response = await apiClient.getAvailableCards();

    if (!response.success) {
      throw new Error(response.message || "API returned failure");
    }

    const cards = response.data || [];

    if (!Array.isArray(cards)) {
      console.error("❌ response.data is not an array!", cards);
      throw new Error("Invalid data format from server");
    }

    console.log(`✅ Received ${cards.length} available cards`);

    container.innerHTML = "";

    if (cards.length === 0) {
      if (noCardsDiv) noCardsDiv.classList.remove("d-none");
      return;
    }

    // ✅ Get list of cards currently in use
    const cardsInUse = await getCardsInUse();

    cards.forEach((card) => {
      const cardNumber = card.card_number || card.cardNumber || "UNKNOWN";
      const cardDbId = card.id;

      const cardBox = document.createElement("div");
      cardBox.className = "visitor-card-box";
      
      // ✅ Check if card is in use
      const isInUse = cardsInUse.includes(cardNumber);
      
      if (isInUse) {
        cardBox.classList.add("card-in-use");
        cardBox.title = "This card is currently in use";
        cardBox.innerHTML = `
          ${cardNumber}
          <span class="badge bg-danger badge-sm">IN USE</span>
        `;
      } else {
        cardBox.textContent = cardNumber;
      }

      cardBox.onclick = function () {
        // ✅ Prevent selection of in-use cards
        if (isInUse) {
          showToast("Error", `Card ${cardNumber} is currently in use. Please select another card.`, "error");
          return;
        }

        document
          .querySelectorAll(".visitor-card-box")
          .forEach((box) => box.classList.remove("selected-card"));

        cardBox.classList.add("selected-card");

        const cardNumInput = document.getElementById("selectedCardNumber");
        const cardIdInput = document.getElementById("selectedCardDbId");

        if (cardNumInput) cardNumInput.value = cardNumber;
        if (cardIdInput) cardIdInput.value = cardDbId;

        console.log(`✅ Selected card: ${cardNumber} (DB ID: ${cardDbId})`);
      };

      container.appendChild(cardBox);
    });

  } catch (error) {
    console.error("❌ Failed to load cards:", error);

    container.innerHTML = `
      <div class="text-center py-4 text-danger">
        <i class="fas fa-exclamation-triangle fa-2x mb-3"></i>
        <p>Failed to load cards</p>
      </div>`;

    if (errorText) errorText.textContent = error.message;
    if (errorDiv) errorDiv.classList.remove("d-none");
  }
}

// ========================== MODAL EVENT ==========================
window.addEventListener("modalOpened", function (e) {
  if (e.detail === "checkInModal") {
    console.log("📢 Check-in modal opened");
    loadAvailableCards();
    
    const idTypeField = document.getElementById("idType");
    if (idTypeField) {
      setTimeout(() => idTypeField.focus(), 100);
    }
  }
});

// ========================== CHECK-IN SUBMISSION ==========================
async function handleVisitorCheckIn(e) {
  e.preventDefault();
  console.log("🚀 Submitting visitor check-in...");

  const form = document.getElementById("visitorCheckInForm");
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const selectedCardDbId = document.getElementById("selectedCardDbId")?.value;
  
  if (!selectedCardDbId || selectedCardDbId === "") {
    showToast("Error", "Please select a visitor card", "error");
    return;
  }

  const isOverride = document.getElementById("blacklistOverride")?.value === "true";

  const visitorData = {
    idType: document.getElementById("idType")?.value || "",
    idNumber: document.getElementById("visitorIdNumber")?.value.trim() || "",
    firstName: document.getElementById("firstName")?.value.trim() || "",
    secondName: document.getElementById("secondName")?.value.trim() || "",
    surname: document.getElementById("lastName")?.value.trim() || "",
    phone: document.getElementById("visitorMobile")?.value.trim() || "",
    email: document.getElementById("visitorEmail")?.value.trim() || "",
    company: document.getElementById("visitorCompany")?.value.trim() || "",
    directorate: document.getElementById("directorate")?.value || "",
    department: document.getElementById("department")?.value || "",
    hostName: document.getElementById("hostName")?.value.trim() || "",
    hostDepartment: document.getElementById("hostDepartment")?.value || "",
    visitFloor: document.getElementById("visitFloor")?.value || "",
    visitSection: document.getElementById("section")?.value || "",
    visitPurpose: document.getElementById("visitPurpose")?.value || "",
    natureOfVisit: document.getElementById("natureOfVisit")?.value || "",
    reasonForVisit: document.getElementById("reasonForVisit")?.value || "",
    expectedDuration: parseInt(document.getElementById("expectedDuration")?.value) || 4,
    cardId: selectedCardDbId,
    isBlacklistOverride: isOverride,
    overrideReason: isOverride ? "Security override by receptionist" : "",
    nationalVerified: false,
    nationalRequestId: "",
  };

  console.log("📦 Check-in payload:", visitorData);

  const submitBtn = document.getElementById("checkInVisitorBtn");
  const originalHtml = submitBtn.innerHTML;
  submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-1"></i>Processing...';
  submitBtn.disabled = true;

  try {
    const response = await apiClient.checkInVisitor(visitorData);

    if (response.success) {
      const fullName = `${visitorData.firstName} ${visitorData.surname}`.trim();
      showToast("Success", `${fullName} checked in successfully ✅`, "success");

      // Refresh data
      if (typeof loadActiveVisitors === "function") {
        try { loadActiveVisitors(); } catch (e) { console.warn('loadActiveVisitors failed:', e); }
      }
      if (typeof loadDashboard === "function") {
        try { loadDashboard(); } catch (e) { console.warn('loadDashboard failed:', e); }
      }
      if (typeof loadCards === "function") {
        try { loadCards(); } catch (e) { console.warn('loadCards failed:', e); }
      }

      clearVisitorForm();
      
      // Close modal
      if (window.nuclearModal) {
        window.nuclearModal.hide("checkInModal");
      } else if (typeof bootstrap !== 'undefined') {
        const modal = bootstrap.Modal.getInstance(document.getElementById('checkInModal'));
        if (modal) modal.hide();
      }

      console.log("✅ Check-in completed");

    } else {
      throw new Error(response.message || "Check-in failed");
    }

  } catch (err) {
    console.error("❌ Check-in error:", err);
    showToast("Error", `Check-in failed: ${err.message}`, "error");

  } finally {
    submitBtn.innerHTML = originalHtml;
    submitBtn.disabled = false;
  }
}

// ========================== DOM READY ==========================
document.addEventListener("DOMContentLoaded", function () {
  console.log("📄 DOM loaded, initializing enhanced check-in module...");
  initializeCheckin();
});

// ========================== GLOBAL EXPORTS ==========================
window.blockEntry = blockEntry;
window.proceedAnyway = proceedAnyway;
window.clearVisitorForm = clearVisitorForm;
window.handleVisitorCheckIn = handleVisitorCheckIn;
window.fetchVisitorData = fetchVisitorData;
window.checkBlacklist = checkBlacklist;
window.loadAvailableCards = loadAvailableCards;

console.log("✅ Enhanced check-in module loaded (Complete Final Production Version)");