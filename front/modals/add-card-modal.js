// =============================================================
// ADD CARD MODAL - ULTIMATE WORKING VERSION
// =============================================================

(function () {
  "use strict";

  console.log("🚀 Loading Add Card Modal (Ultimate Working Version)...");

  // =============================================================
  // MODULE STATE
  // =============================================================

  const AddCardModal = {
    form: null,
    createBtn: null,
    alert: null,
    spinner: null,
    btnText: null,
    isProcessing: false,
    initialized: false,
  };

  // =============================================================
  // INITIALIZATION
  // =============================================================

  function initCardModal() {
    console.log("🔧 Initializing modal...");

    // Get DOM elements
    AddCardModal.form = document.getElementById("addCardForm");
    AddCardModal.createBtn = document.getElementById("createCardBtn");
    AddCardModal.alert = document.getElementById("cardAlert");
    AddCardModal.spinner = document.getElementById("cardSpinner");
    AddCardModal.btnText = document.getElementById("cardBtnText");

    if (!AddCardModal.form || !AddCardModal.createBtn) {
      console.error("❌ Modal elements not found!");
      setTimeout(initCardModal, 500);
      return;
    }

    // Setup event listeners
    setupEventListeners();

    AddCardModal.initialized = true;
    console.log("✅ Modal initialized successfully");
  }

  // =============================================================
  // EVENT LISTENERS - SIMPLIFIED & FIXED
  // =============================================================

  function setupEventListeners() {
    console.log("🔗 Setting up event listeners...");

    // Create button click - FIXED
    AddCardModal.createBtn.addEventListener("click", function (e) {
      console.log("🖱 Create button clicked");
      e.preventDefault();
      handleCreateCard();
    });

    // Form submit - FIXED
    AddCardModal.form.addEventListener("submit", function (e) {
      console.log("📝 Form submit triggered");
      e.preventDefault();
      handleCreateCard();
    });

    // Modal opened event
    window.addEventListener("modalOpened", function (e) {
      if (e.detail === "cardModal") {
        console.log("📢 Modal opened, resetting form");
        resetForm();
        // Focus on card number field
        setTimeout(() => {
          document.getElementById("newCardId")?.focus();
        }, 300);
      }
    });

    // Enter key in form
    AddCardModal.form.addEventListener("keypress", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        console.log("⌨️ Enter key pressed");
        handleCreateCard();
      }
    });

    console.log("✅ Event listeners attached");
  }

  // =============================================================
  // HANDLE CREATE CARD - SIMPLIFIED & WORKING
  // =============================================================

  async function handleCreateCard() {
    console.log("🎯 Starting card creation...");

    // Prevent double submission
    if (AddCardModal.isProcessing) {
      console.warn("⚠️ Already processing");
      return;
    }

    // Hide previous alerts
    hideAlert();

    // Validate form
    if (!validateForm()) {
      console.warn("❌ Form validation failed");
      return;
    }

    // Collect form data
    const cardData = getFormData();
    console.log("📊 Form data:", cardData);

    // Set processing state
    AddCardModal.isProcessing = true;
    setLoadingState(true);

    try {
      console.log("🔄 Attempting to add card via API...");

      // Always try API first if apiClient exists
      console.log("🔄 Adding to add card via API...");

      const result = await apiClient.addCard(cardData);

      if (result.success) {
        console.log("✅ Card added via API:", result);
        showSuccessMessage(cardData.cardId, true);
        // Optional: refresh card list
        if (window.CardManagement && typeof window.CardManagement.loadAllCards === "function") {
  window.CardManagement.loadAllCards();
}
        return;
      } else {
        throw new Error(result.message || "API returned failure");
      }
    } catch (error) {
      console.error("❌ API Error:", error);

      // Show the real API error
      const errorMessage =
        error?.message ||
        (error?.response?.data?.message
          ? error.response.data.message
          : "Unknown error occurred");

      showAlert(
        `<i class="fas fa-exclamation-triangle me-2"></i>${errorMessage}`,
        "danger"
      );

      setLoadingState(false); // Re-enable button
      AddCardModal.isProcessing = false;
    }
  }

  // =============================================================
  // MANUAL CARD ADDITION (GUARANTEED TO WORK)
  // =============================================================

  async function addCardManually(cardData) {
    console.log("🛠 Adding card manually...");

    try {
      // Create card object
      const newCard = {
        id: cardData.cardId,
        type: cardData.cardType || "visitor",
        color: cardData.cardColor || "blue",
        status: cardData.cardStatus || "available",
        notes: cardData.notes || "",
        date_added: new Date().toISOString(),
        assignedTo: null,
        last_used: null,
      };

      console.log("📦 New card object:", newCard);

      // 1. Add to CardManagementModule if exists
      if (window.CardManagementModule) {
        if (!window.CardManagementModule.cards) {
          window.CardManagementModule.cards = [];
        }
        // Remove duplicate if exists
        window.CardManagementModule.cards =
          window.CardManagementModule.cards.filter((c) => c.id !== newCard.id);
        window.CardManagementModule.cards.push(newCard);
        console.log("✅ Added to CardManagementModule");
      }

      // 2. Add to AppState if exists
      if (window.AppState) {
        if (!window.AppState.physicalCards) {
          window.AppState.physicalCards = [];
        }
        // Remove duplicate if exists
        window.AppState.physicalCards = window.AppState.physicalCards.filter(
          (c) => c.id !== newCard.id
        );
        window.AppState.physicalCards.push(newCard);
        console.log("✅ Added to AppState");
      }

      // 3. Direct DOM update to card stack
      updateCardStackDirectly(newCard);

      // 4. Dispatch event for other parts of the system
      document.dispatchEvent(
        new CustomEvent("cardAddedManually", {
          detail: { card: newCard },
        })
      );

      // 5. Show toast notification
      if (typeof showToast === "function") {
        showToast(
          "Success",
          `Card ${newCard.id} added successfully`,
          "success"
        );
      }

      return true;
    } catch (error) {
      console.error("❌ Manual card addition failed:", error);
      return false;
    }
  }

  // =============================================================
  // DIRECT DOM UPDATE (IMMEDIATE VISUAL FEEDBACK)
  // =============================================================

  function updateCardStackDirectly(card) {
    console.log("🎴 Updating card stack directly...");

    const cardStack = document.getElementById("cardStack");
    if (!cardStack) {
      console.warn("⚠️ cardStack element not found");
      return;
    }

    // Create card HTML
    const statusInfo = {
      available: {
        bg: "bg-success",
        text: "text-success",
        icon: "fa-check-circle",
        label: "AVAILABLE",
      },
      maintenance: {
        bg: "bg-warning",
        text: "text-warning",
        icon: "fa-tools",
        label: "MAINTENANCE",
      },
      damaged: {
        bg: "bg-dark",
        text: "text-dark",
        icon: "fa-exclamation-triangle",
        label: "DAMAGED",
      },
    };

    const status = statusInfo[card.status] || statusInfo.available;

    const cardHTML = `
      <div class="available-card" data-card-id="${card.id}">
        <div class="card-header ${
          status.bg
        } text-white d-flex justify-content-between align-items-center">
          <h5 class="mb-0"><i class="fas fa-credit-card me-2"></i>${
            card.id
          }</h5>
          <span class="badge bg-light text-dark">
            ${
              card.type === "visitor"
                ? "VISITOR"
                : card.type === "contractor"
                ? "CONTRACTOR"
                : card.type === "vip"
                ? "VIP"
                : "TEMPORARY"
            }
          </span>
        </div>
        <div class="card-body">
          <p class="mb-2">
            <i class="fas ${status.icon} ${status.text} me-1"></i>
            Status: <strong class="${status.text}">${status.label}</strong>
          </p>
          ${
            card.notes
              ? `
            <p class="mb-2 small text-muted">
              <i class="fas fa-sticky-note me-1"></i>
              ${card.notes.substring(0, 40)}${
                  card.notes.length > 40 ? "..." : ""
                }
            </p>
          `
              : ""
          }
          ${
            card.color && card.color !== "N/A"
              ? `
            <p class="mb-2 small">
              <i class="fas fa-palette me-1"></i>
              Color: <span class="badge bg-${
                card.color
              }">${card.color.toUpperCase()}</span>
            </p>
          `
              : ""
          }
        </div>
      </div>
    `;

    // Insert at the beginning
    cardStack.insertAdjacentHTML("afterbegin", cardHTML);
    console.log("✅ Card added directly to DOM");
  }

  // =============================================================
  // SUCCESS HANDLER
  // =============================================================

  function showSuccessMessage(cardId, apiSuccess = true) {
    const message = apiSuccess
      ? `Card <strong>${cardId}</strong> has been successfully added!`
      : `Card <strong>${cardId}</strong> added locally (offline mode).`;

    const icon = apiSuccess ? "fa-check-circle" : "fa-exclamation-triangle";
    const type = apiSuccess ? "success" : "warning";

    showAlert(
      `<i class="fas ${icon} me-2"></i>${message}
     <br><small class="opacity-75">Ready for the next card.</small>`,
      type
    );

    // === REFRESH THE CARD INVENTORY TABLE ===
    if (
      window.CardInventory &&
      typeof window.CardInventory.load === "function"
    ) {
      setTimeout(() => {
        window.CardInventory.load();
      }, 600);
    }

    // === FULLY RESET THE MODAL FOR NEXT USE (KEEP IT OPEN) ===
    setTimeout(() => {
      // Reset processing flag
      AddCardModal.isProcessing = false;

      // Reset form completely
      resetForm();

      // Re-enable button and remove loading state
      setLoadingState(false);

      // Focus on card number field for quick next entry
      setTimeout(() => {
        const input = document.getElementById("newCardId");
        if (input) input.focus();
      }, 100);

      console.log("Modal cleaned and ready for next card");
    }, 1200);
  }

  // =============================================================
  // FORM VALIDATION
  // =============================================================

  function validateForm() {
    const cardIdInput = document.getElementById("newCardId");
    const cardTypeSelect = document.getElementById("newCardType");
    const cardStatusSelect = document.getElementById("cardStatus");

    const cardId = cardIdInput.value.trim();
    const cardType = cardTypeSelect.value;
    const cardStatus = cardStatusSelect.value;

    // Check card ID
    if (!cardId) {
      showAlert("Please enter a card number", "danger");
      cardIdInput.focus();
      return false;
    }

    if (cardId.length < 3) {
      showAlert("Card number must be at least 3 characters", "danger");
      cardIdInput.focus();
      return false;
    }

    if (!/^NTSA\d{3}$/.test(cardId)) {
      showAlert("Card ID must follow format: NTSA001, NTSA002, etc.", "danger");
      cardIdInput.focus();
      return false;
    }

    const cardNumber = parseInt(cardId.replace("NTSA", ""), 10);
    if (cardNumber < 1 || cardNumber > 200) {
      showAlert(
        "Card number must be between NTSA001 and NTSA200 only",
        "danger"
      );
      cardIdInput.focus();
      return false;
    }

    // Normalize to uppercase and proper zeros
    const normalizedId = "NTSA" + String(cardNumber).padStart(3, "0");
    if (normalizedId !== cardId) {
      showAlert(`Corrected to: ${normalizedId}`, "info");
      cardIdInput.value = normalizedId;
    }

    // Check card type
    if (!cardType) {
      showAlert("Please select a card type", "danger");
      cardTypeSelect.focus();
      return false;
    }

    // Check status
    if (!cardStatus) {
      showAlert("Please select a card status", "danger");
      cardStatusSelect.focus();
      return false;
    }

    return true;
  }

  function checkDuplicateCard(cardId) {
    // Check CardManagementModule
    if (window.CardManagementModule && window.CardManagementModule.cards) {
      return window.CardManagementModule.cards.some(
        (card) => card.id === cardId
      );
    }

    // Check AppState
    if (window.AppState && window.AppState.physicalCards) {
      return window.AppState.physicalCards.some((card) => card.id === cardId);
    }

    // Check CardManagement
    if (window.CardManagement && window.CardManagement.getCards) {
      const cards = window.CardManagement.getCards();
      return cards && cards.some((card) => card.id === cardId);
    }

    return false;
  }

  // =============================================================
  // FORM DATA
  // =============================================================

  function getFormData() {
    let rawId = document.getElementById("newCardId").value.trim().toUpperCase();
    const match = rawId.match(/^NTSA(\d{1,3})$/);
    let cardId = rawId;

    if (match) {
      const num = parseInt(match[1], 10);
      cardId = "NTSA" + String(num).padStart(3, "0");
    }

    return {
      cardId: cardId,
      cardType: document.getElementById("newCardType").value,
      cardColor: document.getElementById("cardColor").value || "blue",
      cardStatus: document.getElementById("cardStatus").value || "available",
      notes: document.getElementById("cardNotes").value.trim(),
    };
  }

  // =============================================================
  // UI HELPERS
  // =============================================================

  function resetForm() {
    if (AddCardModal.form) {
      AddCardModal.form.reset();
      // Set default values
      document.getElementById("cardColor").value = "blue";
      document.getElementById("cardStatus").value = "available";
    }
    hideAlert();
    setLoadingState(false);
    console.log("🔄 Form reset");
  }

  function setLoadingState(isLoading) {
    if (isLoading) {
      AddCardModal.spinner?.classList.remove("d-none");
      if (AddCardModal.btnText)
        AddCardModal.btnText.textContent = "Adding Card...";
      if (AddCardModal.createBtn) {
        AddCardModal.createBtn.disabled = true;
        AddCardModal.createBtn.classList.add("disabled");
      }
    } else {
      AddCardModal.spinner?.classList.add("d-none");
      if (AddCardModal.btnText) AddCardModal.btnText.textContent = "Add Card";
      if (AddCardModal.createBtn) {
        AddCardModal.createBtn.disabled = false;
        AddCardModal.createBtn.classList.remove("disabled");
      }
    }
  }

  function showAlert(message, type = "success") {
    if (!AddCardModal.alert) return;

    AddCardModal.alert.className = `alert alert-${type} alert-dismissible fade show`;
    AddCardModal.alert.innerHTML = `
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    `;
    AddCardModal.alert.classList.remove("d-none");

    // Auto-dismiss after 5 seconds
    setTimeout(() => {
      hideAlert();
    }, 5000);
  }

  function hideAlert() {
    if (AddCardModal.alert) {
      AddCardModal.alert.classList.add("d-none");
    }
  }

  // =============================================================
  // EMERGENCY TEST FUNCTION (FOR DEBUGGING)
  // =============================================================

  window.testAddCardModal = function () {
    console.log("🧪 Testing Add Card Modal...");

    // Fill form with test data
    document.getElementById("newCardId").value =
      "TEST" + Date.now().toString().slice(-4);
    document.getElementById("newCardType").value = "visitor";
    document.getElementById("cardColor").value = "blue";
    document.getElementById("cardStatus").value = "available";
    document.getElementById("cardNotes").value =
      "Test card added via debug function";

    console.log("✅ Form filled with test data");
    console.log('👉 Now click "Add Card" button to test');
  };

  // =============================================================
  // QUICK ADD FUNCTION (ONE-LINER FOR TESTING)
  // =============================================================

  window.quickAddCard = function (cardId) {
    if (!cardId) cardId = "QUICK" + Date.now().toString().slice(-4);

    console.log(`⚡ Quick adding card: ${cardId}`);

    // Create test card
    const testCard = {
      id: cardId,
      type: "visitor",
      color: "green",
      status: "available",
      notes: "Quick added via debug function",
      date_added: new Date().toISOString(),
    };

    // Direct DOM update
    updateCardStackDirectly(testCard);

    showAlert(
      `Card <strong>${cardId}</strong> added via quick function!`,
      "success"
    );

    return testCard;
  };

  // =============================================================
  // AUTO-INITIALIZE
  // =============================================================

  // =============================================================
  // AUTO-INITIALIZE - ROBUST VERSION
  // =============================================================

  function waitForModalAndInit() {
    console.log("🔄 [AddCardModal] Checking if #cardModal exists...");
    const modal = document.getElementById("cardModal");

    if (modal) {
      console.log("✅ [AddCardModal] #cardModal FOUND in DOM");

      // Double-check button exists
      const btn = document.getElementById("createCardBtn");
      if (btn) {
        console.log("✅ [AddCardModal] #createCardBtn FOUND");
      } else {
        console.error("❌ [AddCardModal] #createCardBtn NOT FOUND yet");
      }

      initCardModal();
      return; // Stop polling
    } else {
      console.log(
        "⏳ [AddCardModal] #cardModal not found yet, retrying in 200ms..."
      );
      setTimeout(waitForModalAndInit, 200);
    }
  }

  // Start waiting when the script loads
  waitForModalAndInit();

  // Also try on modalOpened event (extra safety)
  window.addEventListener("modalOpened", function (e) {
    if (e.detail === "cardModal") {
      console.log("📢 [AddCardModal] modalOpened event received for cardModal");
      setTimeout(() => {
        console.log("🔥 Forcing re-initialization due to modalOpened");
        initCardModal();
      }, 100);
    }
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      console.log("📄 DOMContentLoaded - trying init again");
      waitForModalAndInit();
    });
  } else {
    setTimeout(waitForModalAndInit, 500);
  }

  // Extra safety: Re-init if modal opens later
  window.addEventListener("modalOpened", function (e) {
    if (e.detail === "cardModal" && !window.AddCardModal?.initialized) {
      console.log("📢 modalOpened event: forcing re-init");
      initCardModal();
    }
  });

  // Export for debugging
  window.AddCardModal = AddCardModal;

  console.log("✅ Add Card Modal loaded and ready!");
  console.log("💡 Debug commands available:");
  console.log("   - testAddCardModal() - Fill form with test data");
  console.log('   - quickAddCard("NTSA001") - Quick add a card');

  // DEBUG: Force click test
  window.DEBUG_CLICK_ADD_CARD = function () {
    const btn = document.getElementById("createCardBtn");
    if (btn) {
      console.log("🧪 DEBUG: Manually triggering click on Add Card button");
      btn.click();
    } else {
      console.error("❌ Cannot debug click: button not found");
    }
  };

  console.log(
    "🔧 DEBUG TOOL READY: Type DEBUG_CLICK_ADD_CARD() in console to test button"
  );
})();
