// ============================================================================
// VISITOR CHECK-IN MODULE - FINAL PRODUCTION (FIXED FETCH ID)
// ============================================================================
console.log("🚀 Loading Check-in Module...");

// ========================== Initialization ==========================
function initializeCheckin() {
  console.log("🔧 Initializing check-in functionality...");

  const form = document.getElementById("visitorCheckInForm");
  if (form) form.addEventListener("submit", handleVisitorCheckIn);

  const fetchBtn = document.getElementById("fetchVisitorBtn");
  if (fetchBtn) {
    fetchBtn.addEventListener("click", fetchVisitorData());
    console.log("✅ Fetch button listener attached");
  } else {
    console.error("❌ Fetch button not found!");
  }

  const idInput = document.getElementById("visitorIdNumber");
  const phoneInput = document.getElementById("visitorMobile");
  if (idInput) idInput.addEventListener("blur", checkBlacklist);
  if (phoneInput) phoneInput.addEventListener("blur", checkBlacklist);

  const directorateSelect = document.getElementById("directorate");
  if (directorateSelect)
    directorateSelect.addEventListener("change", handleDirectorateChange);

  console.log("✅ Check-in initialization complete");
}

// ========================== Directorate → Department → Section ==========================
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

  deptSelect.innerHTML = '<option value="">Select Department</option>';
  sectionSelect.innerHTML = '<option value="">Select Section</option>';

  if (directorateData[directorate]) {
    directorateData[directorate].departments.forEach((dept) => {
      const opt = document.createElement("option");
      opt.value = dept;
      opt.textContent = dept;
      deptSelect.appendChild(opt);
    });
    directorateData[directorate].sections.forEach((sec) => {
      const opt = document.createElement("option");
      opt.value = sec;
      opt.textContent = sec;
      sectionSelect.appendChild(opt);
    });
  }
}

// ========================== Fetch Visitor Data (FIXED + INTEGRATED) ==========================
async function fetchVisitorData() {
  console.log("🔍 Fetch button clicked");

  const idTypeSelect = document.getElementById("idType");
  const idNumberInput = document.getElementById("visitorIdNumber");

  if (!idTypeSelect || !idNumberInput) {
    console.error("❌ Required form elements not found");
    alert("Form elements not properly loaded");
    return;
  }

  const idType = idTypeSelect.value.trim();
  const idNumber = idNumberInput.value.trim();

  if (!idType) {
    alert("Please select an ID Type first");
    idTypeSelect.focus();
    return;
  }

  if (!idNumber) {
    alert("Please enter an ID Number");
    idNumberInput.focus();
    return;
  }

  const btn = document.getElementById("fetchVisitorBtn");
  const originalHtml = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Fetching...';
  btn.disabled = true;

  try {
    console.log(`📡 Fetching visitor data for: ${idType}/${idNumber}`);

    // ⭐⭐⭐ YOUR REAL API URL HERE ⭐⭐⭐
    const url=`http://197.248.4.237/kra/validate-id?taxpayer_id=${idNumber}&taxpayer_type=KE`;
    const apiUrl = `/api/visitors/${idType}/${idNumber}`;

    const response = await fetch(url);
    console.log("Response status:", response.status);

    if (!response.ok) {
      throw new Error(`Visitor not found`);
    }

    const data = await response.json();
    console.log("Fetched data:", data);

    // ==========================
    // Populate form fields
    // ==========================

    const fullName=data.taxpayer_name.split(" ");
    document.getElementById("firstName").value=fullName[0];
    document.getElementById("secondName").value=fullName[1];
    document.getElementById("lastName").value=fullName[3];

    // document.getElementById("firstName").value =
    //   data.firstName || data.first_name || "";
    // document.getElementById("secondName").value =
    //   data.secondName || data.second_name || "";
    // document.getElementById("lastName").value =
    //   data.lastName || data.last_name || data.surname || "";
    document.getElementById("visitorMobile").value =
      data.mobile || data.phone || "";

    // Success toast
    if (typeof showToast === "function") {
      showToast(
        "Success",
        "Visitor details fetched successfully ✅",
        "success"
      );
    } else {
      alert("Visitor details fetched successfully");
    }
  } catch (error) {
    console.warn("⚠️ Fetch failed:", error.message);

    // Clear form for manual typing
    document.getElementById("firstName").value = "";
    document.getElementById("secondName").value = "";
    document.getElementById("lastName").value = "";
    document.getElementById("visitorMobile").value = "";

    if (typeof showToast === "function") {
      showToast("Info", "Visitor not found. Enter details manually.", "info");
    } else {
      alert("Visitor not found. Enter details manually.");
    }

    // Focus first name to start typing
    document.getElementById("firstName").focus();
  } finally {
    btn.innerHTML = originalHtml;
    btn.disabled = false;
  }
}
// ========================== Blacklist Check ==========================
async function checkBlacklist() {
  const idNumber = document.getElementById("visitorIdNumber")?.value.trim();
  const phoneRaw = document.getElementById("visitorMobile")?.value.trim();
  if (!idNumber && !phoneRaw) return;

  const phone = phoneRaw ? phoneRaw.replace(/\D/g, "") : ""; // Normalize phone
  const alertBox = document.getElementById("blacklistCheck");
  if (!alertBox) return;

  // Show loading spinner
  alertBox.classList.remove("hidden");
  alertBox.innerHTML = `<div class="alert alert-info">
    <i class="fas fa-spinner fa-spin me-1"></i> Checking blacklist...
  </div>`;

  try {
    const res = await fetch("/api/blacklist");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    // Handle both response formats
    const blacklistArray = Array.isArray(data) ? data : data.data || [];

    const match = blacklistArray.find(p => 
      p.status === "active" &&
      (p.id_number === idNumber || (p.phone || "").replace(/\D/g, "") === phone)
    );

    if (match) {
      alertBox.innerHTML = `
        <div class="alert alert-danger">
          <h6><i class="fas fa-exclamation-triangle me-1"></i>BLACKLISTED VISITOR</h6>
          <p><strong>${match.full_name}</strong> is currently blacklisted.</p>
          <p><strong>Reason:</strong> ${match.reason.replace(/_/g, " ")}</p>
          ${match.notes ? `<p><strong>Notes:</strong> ${match.notes}</p>` : ""}
          <div class="d-flex gap-2 mt-3">
            <button class="btn btn-sm btn-danger" onclick="blockEntry()">
              <i class="fas fa-ban me-1"></i>Block Entry
            </button>
            <button class="btn btn-sm btn-warning" onclick="proceedAnyway()">
              <i class="fas fa-exclamation me-1"></i>Proceed Anyway
            </button>
            <button class="btn btn-sm btn-secondary" onclick="clearVisitorForm()">
              <i class="fas fa-times me-1"></i>Clear Form
            </button>
          </div>
        </div>`;
      console.log("⚠️ Blacklisted visitor detected:", match.full_name);

    } else {
      alertBox.innerHTML = `<div class="alert alert-success">
        <i class="fas fa-check me-1"></i> Visitor is not blacklisted.
      </div>`;
      console.log("✅ No blacklist match found");
    }

  } catch (err) {
    console.error("❌ Blacklist check error:", err);
    alertBox.innerHTML = `<div class="alert alert-warning">
      <i class="fas fa-exclamation-triangle me-1"></i>
      Blacklist check failed: ${err.message}
    </div>`;
  }
}


// ========================== Blacklist Actions ==========================
function blockEntry() {
  if (typeof showToast === "function") {
    showToast(
      "Blocked",
      "Entry has been blocked for security reasons",
      "error"
    );
  } else {
    alert("Entry blocked for security reasons");
  }
  clearVisitorForm();
}

function proceedAnyway() {
  const alertBox = document.getElementById("blacklistCheck");
  alertBox.classList.add("hidden");

  if (typeof showToast === "function") {
    showToast(
      "Warning",
      "Proceeding with blacklisted visitor - ensure proper authorization",
      "warning"
    );
  } else {
    alert(
      "⚠️ Proceeding with blacklisted visitor - ensure proper authorization"
    );
  }

  console.log("⚠️ Admin override: Proceeding with blacklisted visitor");
}

function clearVisitorForm() {
  const form = document.getElementById("visitorCheckInForm");
  if (form) form.reset();

  const alertBox = document.getElementById("blacklistCheck");
  if (alertBox) alertBox.classList.add("hidden");

  const selectedCardInput = document.getElementById("selectedCardId");
  if (selectedCardInput) selectedCardInput.value = "";

  console.log("🧹 Form cleared");
}
// Array of used card IDs - you can populate from AppState or API
let usedCards = []; // Example: ['NTSA001', 'NTSA002']

// Load available cards for selection
async function loadAvailableCards() {
  const container = document.getElementById("availableCards");
  const errorDiv = document.getElementById("cardSelectionError");
  const errorText = document.getElementById("cardErrorText");
  const noCardsDiv = document.getElementById("noAvailableCards");
  const hiddenInput = document.getElementById("selectedCardId");

  if (!container) {
    console.error("❌ availableCards container not found");
    return;
  }

  // Reset UI
  container.innerHTML = `
    <div class="text-center py-4">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-2 text-muted">Loading available cards...</p>
    </div>
  `;
  errorDiv?.classList.add("d-none");
  noCardsDiv?.classList.add("d-none");
  if (hiddenInput) hiddenInput.value = "";

  document.querySelectorAll(".visitor-card-box").forEach((box) => {
    box.classList.remove("selected-card");
  });

  try {
    console.log("📡 Calling apiClient.getAvailableCards()...");

    const response = await apiClient.getAvailableCards();

    console.log("🔍 Full API Response:", response);
    console.log("🔍 response.success:", response.success);
    console.log("🔍 response.data:", response.data);
    console.log("🔍 response.data type:", typeof response.data);
    console.log(
      "🔍 response.data length:",
      Array.isArray(response.data) ? response.data.length : "not array"
    );

    if (!response.success) {
      throw new Error(response.message || "API returned failure");
    }

    const cards = response.data || [];

    if (!Array.isArray(cards)) {
      console.error("❌ response.data is not an array!", cards);
      throw new Error("Invalid data format from server");
    }

    console.log(`✅ Received ${cards.length} available cards from database`);

    // Log the first few cards to inspect structure
    cards.slice(0, 5).forEach((card, index) => {
      console.log(`Card ${index + 1}:`, card);
      console.log(`  - id:`, card.id);
      console.log(`  - card_number:`, card.card_number);
      console.log(`  - card_type:`, card.card_type || card.cardType);
    });

    container.innerHTML = "";

    if (cards.length === 0) {
      noCardsDiv?.classList.remove("d-none");
      console.log("⚠️ No available cards found");
      return;
    }

    cards.forEach((card) => {
      const cardNumber = card.card_number || "UNKNOWN";
      const cardDbId = card.id; // numeric auto-increment ID

      console.log(`Card: ${cardNumber} (DB ID: ${cardDbId})`);

      const cardBox = document.createElement("div");
      cardBox.className = "visitor-card-box";
      cardBox.textContent = cardNumber;

      cardBox.onclick = function () {
        // Deselect all
        document
          .querySelectorAll(".visitor-card-box")
          .forEach((box) => box.classList.remove("selected-card"));

        // Select this one
        cardBox.classList.add("selected-card");

        // Store both values
        document.getElementById("selectedCardNumber").value = cardNumber;
        document.getElementById("selectedCardDbId").value = cardDbId;

        console.log(`Selected: ${cardNumber} → sending DB ID: ${cardDbId}`);
      };

      container.appendChild(cardBox);
    });

    console.log("Cards rendered successfully");
  } catch (error) {
    console.error("Failed to load available cards:", error);
    console.error("Error stack:", error.stack);

    container.innerHTML = `<div class="text-center py-4 text-danger">
      <i class="fas fa-exclamation-triangle fa-2x mb-3"></i>
      <p>Failed to load cards</p>
    </div>`;

    if (errorText) errorText.textContent = error.message || "Unknown error";
    errorDiv?.classList.remove("d-none");
  }
}

// Call this function when modal opens
// Call this function when modal opens
window.addEventListener("modalOpened", function (e) {
  if (e.detail === "checkInModal") {
    console.log("📢 Check-in modal opened → loading available cards");
    loadAvailableCards();
    document.getElementById("idType")?.focus();
  }
});

// ========================== Check-in Submission ==========================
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
    if (typeof showToast === "function") {
      showToast("Error", "Please select a visitor card", "error");
    } else {
      alert("Please select a visitor card");
    }
    return;
  }

  // Build payload exactly as apiClient.checkInVisitor() expects
  const visitorData = {
    idType: document.getElementById("idType").value || "",
    idNumber: document.getElementById("visitorIdNumber").value.trim() || "",
    firstName: document.getElementById("firstName").value.trim() || "",
    secondName: document.getElementById("secondName").value.trim() || "",
    surname: document.getElementById("lastName").value.trim() || "",
    phone: document.getElementById("visitorMobile").value.trim() || "",
    email: "", // not in form yet
    company: "", // not in form
    directorate: document.getElementById("directorate").value || "",
    department: document.getElementById("department").value || "",
    hostName: "", // optional
    hostDepartment: "", // optional
    visitFloor: document.getElementById("visitFloor").value || "",
    visitSection: document.getElementById("section").value || "",
    visitPurpose: "", // not in form
    natureOfVisit: document.getElementById("natureOfVisit").value || "",
    reasonForVisit: document.getElementById("reasonForVisit").value || "",
    expectedDuration: 4, // default
    cardId: selectedCardDbId,
    isBlacklistOverride: false,
    overrideReason: "",
    nationalVerified: false,
    nationalRequestId: "",
  };

  console.log("Final check-in payload:", visitorData);

  const submitBtn = document.getElementById("checkInVisitorBtn");
  const originalHtml = submitBtn.innerHTML;
  submitBtn.innerHTML =
    '<i class="fas fa-spinner fa-spin me-1"></i>Processing...';
  submitBtn.disabled = true;

  try {
    const response = await apiClient.checkInVisitor(visitorData);

    console.log("Check-in response:", response);

    if (response.success) {
      if (typeof showToast === "function") {
        showToast(
          "Success",
          `Visitor ${visitorData.firstName} ${visitorData.surname} checked in successfully ✅`,
          "success"
        );
      } else {
        alert("Visitor checked in successfully!");
      }

      // Refresh relevant data
      if (typeof loadActiveVisitors === "function") loadActiveVisitors();
      if (typeof loadDashboard === "function") loadDashboard();
      if (typeof loadCards === "function") loadCards();

      // Clear and close
      clearVisitorForm();
      window.nuclearModal.hide("checkInModal");

      console.log("✅ Check-in completed successfully");
    } else {
      throw new Error(response.message || "Check-in failed");
    }
  } catch (err) {
    console.error("❌ Check-in error:", err);
    if (typeof showToast === "function") {
      showToast("Error", "Check-in failed: " + err.message, "error");
    } else {
      alert("Check-in failed: " + err.message);
    }
  } finally {
    submitBtn.innerHTML = originalHtml;
    submitBtn.disabled = false;
  }
}

// ========================== DOM Ready ==========================
document.addEventListener("DOMContentLoaded", function () {
  console.log("📄 DOM loaded, initializing check-in module...");
  initializeCheckin();
});

// Make functions global for inline onclick handlers
window.blockEntry = blockEntry;
window.proceedAnyway = proceedAnyway;
window.clearVisitorForm = clearVisitorForm;
window.handleVisitorCheckIn = handleVisitorCheckIn;
window.fetchVisitorData = fetchVisitorData;
window.checkBlacklist = checkBlacklist;

console.log("✅ Check-in module loaded and ready");
