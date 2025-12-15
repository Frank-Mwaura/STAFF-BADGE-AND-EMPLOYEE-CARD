// ============================================================================
// CARD OPERATIONS MODULE - FINAL PRODUCTION VERSION
// ============================================================================

console.log("🚀 Loading Card Operations Module...");

(function () {
  "use strict";

  // ============================================================================
  // VALIDATION
  // ============================================================================

  function isValidCardId(id) {
    return /^[a-zA-Z0-9_-]+$/.test(id);
  }

  // ============================================================================
  // ADD CARD
  // ============================================================================

  async function handleAddCard() {
    console.log("➕ Adding new card...");

    const cardId = document.getElementById("newCardId").value.trim();
    const cardType = document.getElementById("newCardType").value;
    const notes = document.getElementById("cardNotes").value.trim();

    // ------------------ VALIDATION ------------------
    if (!cardId || !cardType) {
      showToast("Validation Error", "Please fill in all required fields", "error");
      return;
    }

    if (!isValidCardId(cardId)) {
      showToast("Validation Error", "Card ID must be alphanumeric", "error");
      return;
    }

    // Duplicate check
    if (AppState.physicalCards?.some((c) => c.id === cardId)) {
      showToast("Duplicate Card", `Card ${cardId} already exists!`, "error");
      return;
    }

    // ------------------ UI LOADING STATE ------------------
    const createBtn = document.getElementById("createCardBtn");
    const originalText = createBtn.innerHTML;

    createBtn.innerHTML =
      '<i class="fas fa-spinner fa-spin me-2"></i>Adding Card...';
    createBtn.disabled = true;

    try {
      const cardData = {
        card_id: cardId,
        card_type: cardType,
        notes: notes || `New ${cardType} card`,
        status: "available",
      };

      // ------------------ API REQUEST ------------------
      console.log("📡 Sending card data to API:", cardData);

      const response = await apiClient.request("cards", cardData, "POST");

      if (!response.success) {
        throw new Error(response.message || "Failed to create card");
      }

      console.log("✅ API card creation success");

      // ------------------ UPDATE LOCAL APP STATE ------------------
      const newCard = {
        id: cardId,
        status: "available",
        card_type: cardType,
        notes: notes || `New ${cardType} card`,
        rfid_code: `RFID${cardId}`,
      };

      AppState.addCard(newCard);

      console.log("📦 Added to AppState:", newCard);

      // ------------------ LOGGING ------------------
      logSystemActivity(
        "Card Creation",
        `New ${cardType} card ${cardId} added`
      );

      // ------------------ REFRESH UI ------------------
      loadCardManagement();
      updateVisitorCounts();

      // Hide modal
      const modal = bootstrap.Modal.getInstance(
        document.getElementById("addCardModal")
      );
      if (modal) modal.hide();

      // Success message
      showToast("Success", `Card ${cardId} added successfully!`, "success");

      // Reset form
      document.getElementById("addCardForm").reset();
    } catch (error) {
      console.error("❌ Card creation error:", error);
      showToast("Error", `Failed to create card: ${error.message}`, "error");
    } finally {
      // Restore button
      createBtn.innerHTML = originalText;
      createBtn.disabled = false;
    }
  }

  // ============================================================================
  // EDIT CARD
  // ============================================================================

  function editCard(cardId) {
    console.log(`✏️ Editing card: ${cardId}`);

    const card = AppState.physicalCards?.find((c) => c.id === cardId);

    if (!card) {
      showToast("Error", "Card not found", "error");
      return;
    }

    const newNotes = prompt("Edit card notes:", card.notes);

    if (newNotes !== null) {
      AppState.updateCard(cardId, { notes: newNotes });

      logSystemActivity("Card Update", `Card ${cardId} notes updated`);
      loadCardManagement();

      showToast("Success", `Card ${cardId} updated`, "success");
    }
  }

  // ============================================================================
  // EXPORT MODULE
  // ============================================================================

  window.CardOperations = {
    add: handleAddCard,
    edit: editCard,
  };

  // ============================================================================
  // EVENT LISTENERS
  // ============================================================================

  document
    .getElementById("createCardBtn")
    ?.addEventListener("click", handleAddCard);

  console.log("✅ Card Operations Module Ready");
})();
