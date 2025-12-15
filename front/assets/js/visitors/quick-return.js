// assets/js/visitors/quick-return.js
// Quick Return / Check-Out Module

console.log("🚀 Loading Quick Return Module...");

function initializeQuickReturn() {
  console.log("🔧 Initializing Quick Return functionality...");

  const elements = {
    cardInput: document.getElementById("returnCardNumber"),
    processBtn: document.getElementById("processReturnBtn"),
    visitorInfo: document.getElementById("returnVisitorInfo"),
    successAlert: document.getElementById("returnSuccessAlert"),
    errorAlert: document.getElementById("returnAlert"),
    scanningSpinner: document.getElementById("scanningSpinner"),
    processSpinner: document.getElementById("processSpinner"),
    processBtnText: document.getElementById("processBtnText"),
  };

  if (!elements.cardInput || !elements.processBtn) {
    console.warn("Quick Return elements not ready yet, retrying...");
    setTimeout(initializeQuickReturn, 100);
    return;
  }

  console.log("✅ Quick Return elements ready");

  let currentCardNumber = "";
  let lookupTimeout;

  function resetForm() {
    elements.cardInput.value = "";
    elements.processBtn.disabled = true;
    elements.visitorInfo.classList.add("d-none");
    elements.successAlert.classList.add("d-none");
    elements.errorAlert.classList.add("d-none");
    elements.scanningSpinner.classList.add("d-none");
    elements.processSpinner.classList.add("d-none");
    elements.processBtnText.textContent = "Process Return";
    currentCardNumber = "";
  }

  // Reset on modal open
  window.addEventListener("modalOpened", (e) => {
    if (e.detail === "quickReturnModal") {
      console.log("Quick Return modal opened");
      resetForm();
      setTimeout(() => elements.cardInput.focus(), 300);
    }
  });

  // Live search
  elements.cardInput.addEventListener("input", function () {
    clearTimeout(lookupTimeout);
    const value = this.value.trim().toUpperCase();

    elements.visitorInfo.classList.add("d-none");
    elements.successAlert.classList.add("d-none");
    elements.errorAlert.classList.add("d-none");
    elements.processBtn.disabled = true;

    if (value.length >= 6) {
      elements.scanningSpinner.classList.remove("d-none");
      lookupTimeout = setTimeout(() => searchVisitor(value), 600);
    } else {
      elements.scanningSpinner.classList.add("d-none");
    }
  });

  elements.cardInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const value = this.value.trim().toUpperCase();
      if (value) {
        elements.scanningSpinner.classList.remove("d-none");
        searchVisitor(value);
      }
    }
  });

  async function searchVisitor(cardNumber) {
    try {
      const response = await apiClient.getVisitorByCard(cardNumber);
      elements.scanningSpinner.classList.add("d-none");

      if (response.success && response.data) {
        const v = response.data;
        currentCardNumber = cardNumber;

        document.getElementById("returnVisitorName").textContent =
          [v.first_name, v.second_name, v.surname].filter(Boolean).join(" ") ||
          "Unknown Visitor";
        document.getElementById("returnIdType").textContent = "National ID";
        document.getElementById("returnIdNumber").textContent =
          v.id_number || "-";
        document.getElementById("returnMobile").textContent = v.phone || "-";
        document.getElementById("returnDirectorate").textContent =
          v.directorate || "-";
        document.getElementById("returnDepartment").textContent =
          v.department || "-";
        document.getElementById("returnSection").textContent =
          v.visit_section || "-";
        document.getElementById("returnFloor").textContent =
          v.visit_floor || "-";

        const checkIn = new Date(v.check_in_time);
        document.getElementById("returnCheckInTime").textContent =
          checkIn.toLocaleString("en-KE", {
            dateStyle: "medium",
            timeStyle: "short",
          });

        const durationMs = Date.now() - checkIn.getTime();
        const hrs = Math.floor(durationMs / 3600000);
        const mins = Math.floor((durationMs % 3600000) / 60000);
        document.getElementById(
          "returnDurationBadge"
        ).innerHTML = `<i class="fas fa-clock me-1"></i>${hrs
          .toString()
          .padStart(2, "0")}:${mins.toString().padStart(2, "0")}`;

        elements.visitorInfo.classList.remove("d-none");
        elements.processBtn.disabled = false;
        elements.errorAlert.classList.add("d-none");
      } else {
        throw new Error(response.message || "No active visitor");
      }
    } catch (err) {
      elements.scanningSpinner.classList.add("d-none");
      elements.visitorInfo.classList.add("d-none");
      elements.processBtn.disabled = true;
      elements.errorAlert.classList.remove("d-none");
      document.getElementById("returnErrorMsg").textContent =
        err.message || "Card not found";
    }
  }

  // Process check-out
  elements.processBtn.addEventListener("click", async function () {
    if (!currentCardNumber) return;

    elements.processSpinner.classList.remove("d-none");
    elements.processBtnText.textContent = "Processing...";
    this.disabled = true;

    try {
      const response = await apiClient.quickCheckOutByCard(currentCardNumber);
      if (response.success) {
        const name = document.getElementById("returnVisitorName").textContent;
        elements.successAlert.classList.remove("d-none");
        document.getElementById(
          "returnSuccessMsg"
        ).textContent = `✅ ${name} checked out successfully! Card ${currentCardNumber} is now available.`;
        elements.visitorInfo.classList.add("d-none");

        setTimeout(() => {
          window.nuclearModal.hide("quickReturnModal");
          if (typeof loadActiveVisitors === "function") loadActiveVisitors();
          if (typeof loadDashboard === "function") loadDashboard();
        }, 2500);
      } else {
        throw new Error(response.message || "Failed");
      }
    } catch (err) {
      elements.processSpinner.classList.add("d-none");
      elements.processBtnText.textContent = "Process Return";
      this.disabled = false;
      elements.errorAlert.classList.remove("d-none");
      document.getElementById("returnErrorMsg").textContent =
        err.message || "Check-out failed";
    }
  });

  console.log("✅ Quick Return initialization complete");
}

// Auto-init on DOM load
document.addEventListener("DOMContentLoaded", function () {
  console.log("📄 DOM loaded, initializing Quick Return module...");
  initializeQuickReturn();
});

console.log("✅ Quick Return module loaded and ready");
