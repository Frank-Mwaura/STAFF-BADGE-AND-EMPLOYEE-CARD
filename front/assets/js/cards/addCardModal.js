// ============================================================================
// ADD CARD MODAL MODULE – FINAL PRODUCTION VERSION
// ============================================================================

(function () {
  'use strict';

  // Module State
  const AddCardModal = {
    form: null,
    createBtn: null,
    alert: null,
    spinner: null,
    btnText: null,
    isProcessing: false,
    initialized: false
  };

  // Initialize Modal
  function initCardModal() {
    if (AddCardModal.initialized) return;

    AddCardModal.form = document.getElementById('addCardForm');
    AddCardModal.createBtn = document.getElementById('createCardBtn');
    AddCardModal.alert = document.getElementById('cardAlert');
    AddCardModal.spinner = document.getElementById('cardSpinner');
    AddCardModal.btnText = document.getElementById('cardBtnText');

    if (!AddCardModal.form || !AddCardModal.createBtn) {
      setTimeout(initCardModal, 500);
      return;
    }

    setupEventListeners();
    AddCardModal.initialized = true;
    console.log('✅ Add Card Modal initialized');
  }

  // Event Listeners
  function setupEventListeners() {
    AddCardModal.createBtn.addEventListener('click', handleCreateCard);

    AddCardModal.form.addEventListener('submit', function (e) {
      e.preventDefault();
      handleCreateCard();
    });

    const modalElement = document.getElementById('addCardModal');
    if (modalElement) {
      modalElement.addEventListener('shown.bs.modal', resetForm);
    }

    AddCardModal.form.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleCreateCard();
      }
    });
  }

  // Handle Create Card
  async function handleCreateCard() {
    if (AddCardModal.isProcessing) return;

    if (!validateForm()) return;

    const cardData = getFormData();
    setLoadingState(true);

    try {
      let result = null;

      if (window.CardManagement && typeof window.CardManagement.addNewCard === 'function') {
        result = await window.CardManagement.addNewCard(cardData);
      } else if (typeof addNewCard === 'function') {
        result = await addNewCard(cardData);
      } else {
        result = await addCardManually(cardData);
      }

      showSuccessMessage(result);
    } catch (error) {
      console.error('❌ Error Adding Card:', error);
      showAlert(`Failed to add card: ${error.message || error}`, "danger");
    } finally {
      setLoadingState(false);
    }
  }

  // Manual Fallback
  async function addCardManually(cardData) {
    console.warn("⚠️ Using manual card add fallback.");

    const newCard = {
      id: "CARD-" + Date.now(),
      ...cardData
    };

    if (window.CardManagementModule) {
      try {
        CardManagementModule.physicalCards.unshift(newCard);
      } catch {}
    }

    if (window.AppState) {
      try {
        AppState.physicalCards.push(newCard);
      } catch {}
    }

    updateCardStackDirectly(newCard);

    document.dispatchEvent(new CustomEvent("cardAddedManually", { detail: newCard }));

    if (window.showToast) {
      showToast("Card added successfully (manual fallback)", "success");
    }

    return newCard;
  }

  // Update Card UI Directly
  function updateCardStackDirectly(card) {
    const container = document.getElementById("cardStack");
    if (!container) return;

    const cardElement = document.createElement("div");
    cardElement.className = "card shadow-sm mb-3";
    cardElement.innerHTML = `
      <div class="card-header bg-light d-flex justify-content-between">
        <strong>${card.cardId}</strong>
        <span class="badge" style="background:${card.cardColor || "gray"};">
          ${card.cardType}
        </span>
      </div>
      <div class="card-body">
        <p class="mb-1"><strong>Status:</strong> ${card.cardStatus}</p>
        <p class="mb-1"><strong>Notes:</strong> ${card.notes || "None"}</p>
        <small class="text-muted">Added: ${card.dateAdded}</small>
      </div>
    `;

    container.prepend(cardElement);
  }

  // Success Message
  function showSuccessMessage(card) {
    showAlert("Card added successfully!", "success");

    document.dispatchEvent(new CustomEvent("refreshCardLists"));

    if (window.loadCardManagement) loadCardManagement();
    if (window.loadAllCards) loadAllCards();

    setTimeout(() => {
      if (window.bootstrap) {
        const modal = bootstrap.Modal.getInstance(document.getElementById('addCardModal'));
        if (modal) modal.hide();
      }
    }, 1200);

    resetForm();
  }

  // Validate Form
  function validateForm() {
    const cardId = document.getElementById('cardId').value.trim();
    const cardType = document.getElementById('cardType').value;
    const cardStatus = document.getElementById('cardStatus').value;

    if (!cardId || cardId.length < 4) {
      showAlert("Card number must be at least 4 characters.", "danger");
      return false;
    }

    if (window.AppState && AppState.physicalCards.some(c => c.cardId === cardId)) {
      showAlert("Card already exists!", "danger");
      return false;
    }

    if (!cardType) {
      showAlert("Please select card type.", "danger");
      return false;
    }

    if (!cardStatus) {
      showAlert("Please select status.", "danger");
      return false;
    }

    return true;
  }

  // Get Form Data
  function getFormData() {
    return {
      cardId: document.getElementById('cardId').value.trim(),
      cardType: document.getElementById('cardType').value,
      cardColor: document.getElementById('cardColor').value,
      cardStatus: document.getElementById('cardStatus').value,
      notes: document.getElementById('notes').value.trim(),
      dateAdded: new Date().toLocaleString()
    };
  }

  // Reset Form
  function resetForm() {
    AddCardModal.form.reset();
    hideAlert();
  }

  // Loading State
  function setLoadingState(isLoading) {
    AddCardModal.isProcessing = isLoading;
    AddCardModal.createBtn.disabled = isLoading;
    AddCardModal.spinner.classList.toggle('d-none', !isLoading);
    AddCardModal.btnText.textContent = isLoading ? "Adding..." : "Add Card";
  }

  // Alerts
  function showAlert(message, type = "success") {
    AddCardModal.alert.className = `alert alert-${type}`;
    AddCardModal.alert.textContent = message;
    AddCardModal.alert.classList.remove("d-none");

    setTimeout(hideAlert, 5000);
  }

  function hideAlert() {
    AddCardModal.alert.classList.add("d-none");
  }

  // Auto Init
  document.addEventListener("DOMContentLoaded", initCardModal);

  // Expose for Debugging
  window.AddCardModalModule = {
    init: initCardModal
  };

})();
