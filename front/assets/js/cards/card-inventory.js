// assets/js/cards/card-inventory.js
(function () {
  "use strict";

  console.log("Card Inventory Module loaded");

  const tableBody = document.getElementById("cardInventoryTableBody");
  const loadingRow = document.getElementById("cardLoadingRow");
  const emptyRow = document.getElementById("cardEmptyRow");
  const errorDiv = document.getElementById("cardInventoryError");
  const errorMsg = document.getElementById("cardErrorMessage");

  let isLoading = false; // Prevent multiple simultaneous loads

  async function loadCards() {
    // Prevent duplicate calls
    if (isLoading) {
      console.log("Already loading cards, skipping duplicate request");
      return;
    }

    isLoading = true;

    // Always fully reset the table body
    tableBody.innerHTML = "";
    errorDiv.classList.add("d-none");

    // Show loading state
    tableBody.appendChild(loadingRow.cloneNode(true));
    loadingRow.classList.remove("d-none");

    try {
      const response = await apiClient.getAllCards();

      if (!response.success) {
        throw new Error(response.message || "Failed to fetch cards");
      }

      const cards = response.data || [];

      // Remove loading row
      const currentLoading = tableBody.querySelector("tr");
      if (currentLoading) currentLoading.remove();

      // Clear again just in case
      tableBody.innerHTML = "";

      if (cards.length === 0) {
        emptyRow.classList.remove("d-none");
        tableBody.appendChild(emptyRow.cloneNode(true));
        isLoading = false;
        return;
      }

      // Render cards
      cards.forEach((card, index) => {
        const statusBadge = getStatusBadge(card.status || "available");
        const typeBadge = getTypeBadge(card.card_type || "visitor");
        const colorBadge = getColorBadge(card.card_color);

        const holder = card.visitor_name
          ? escapeHtml(card.visitor_name)
          : '<em class="text-muted">None</em>';

        const checkIn = card.check_in_time
          ? new Date(card.check_in_time).toLocaleString()
          : '<em class="text-muted">—</em>';

        const notes = card.notes
          ? escapeHtml(
              card.notes.length > 40
                ? card.notes.substring(0, 40) + "..."
                : card.notes
            )
          : '<em class="text-muted">—</em>';

        const row = document.createElement("tr");
        row.innerHTML = `
          <td><strong>${index + 1}</strong></td>
          <td><span class="fw-bold">${escapeHtml(
            card.card_number || card.id
          )}</span></td>
          <td>${typeBadge}</td>
          <td>${colorBadge}</td>
          <td>${statusBadge}</td>
          <td>${holder}</td>
          <td>${checkIn}</td>
          <td>${notes}</td>
          <td>
            <button class="btn btn-sm btn-outline-primary me-1" title="View Details">
              <i class="fas fa-eye"></i>
            </button>
            <button class="btn btn-sm btn-outline-warning" title="Set Maintenance"
                    onclick="CardInventory.setMaintenance('${escapeHtml(
                      card.card_number || card.id
                    )}')">
              <i class="fas fa-tools"></i>
            </button>
          </td>
        `;
        tableBody.appendChild(row);
      });
    } catch (err) {
      console.error("Failed to load cards:", err);
      tableBody.innerHTML = "";
      errorMsg.textContent = err.message || "Connection failed";
      errorDiv.classList.remove("d-none");
    } finally {
      isLoading = false;
    }
  }

  function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }

  function getStatusBadge(status) {
    const map = {
      available: '<span class="badge bg-success">Available</span>',
      "in-use": '<span class="badge bg-info text-dark">In Use</span>',
      maintenance:
        '<span class="badge bg-warning text-dark">Maintenance</span>',
      damaged: '<span class="badge bg-danger">Damaged</span>',
      lost: '<span class="badge bg-secondary">Lost</span>',
    };
    return map[status] || '<span class="badge bg-secondary">Unknown</span>';
  }

  function getTypeBadge(type) {
    const map = {
      visitor: '<span class="badge bg-primary">Visitor</span>',
      contractor: '<span class="badge bg-secondary">Contractor</span>',
      vip: '<span class="badge bg-dark text-white">VIP</span>',
      temporary: '<span class="badge bg-info text-dark">Temporary</span>',
    };
    return (
      map[type?.toLowerCase()] ||
      '<span class="badge bg-light text-dark">Standard</span>'
    );
  }

  function getColorBadge(color) {
    if (!color || color === "N/A") return '<em class="text-muted">—</em>';
    return `<span class="badge bg-${color} text-dark">${color.toUpperCase()}</span>`;
  }

  async function setMaintenance(cardId) {
    if (!confirm(`Set card ${cardId} to Maintenance?`)) return;
    try {
      const res = await apiClient.updateCardStatus(
        cardId,
        "maintenance",
        "Set via inventory"
      );
      if (res.success) {
        alert("Status updated!");
        loadCards(); // Refresh the list
      } else {
        throw new Error(res.message || "Update failed");
      }
    } catch (e) {
      alert("Failed: " + e.message);
    }
  }

  // Public API
  window.CardInventory = {
    load: loadCards,
    setMaintenance,
  };

  // Load when section is shown
  window.addEventListener("sectionShown", (e) => {
    if (e.detail === "cardManagementSection") {
      loadCards();
    }
  });

  // Optional: load immediately if already on the section (e.g. page refresh)
  document.addEventListener("DOMContentLoaded", () => {
    const section = document.getElementById("cardManagementSection");
    if (section && !section.classList.contains("hidden")) {
      loadCards();
    }
  });

  console.log("Card Inventory Module ready");
})();
