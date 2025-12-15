// assets/js/visitors/visitor-management.js - Load active visitors into table

console.log("Visitor Management module loaded");

async function loadActiveVisitors() {
  const tbody = document.getElementById("activeVisitorsTableBody");
  if (!tbody) return;

  // Loading state
  tbody.innerHTML = `
    <tr>
      <td colspan="6" class="text-center py-4">
        <div class="spinner-border text-primary"></div>
        <p class="mt-2 text-muted">Loading active visitors...</p>
      </td>
    </tr>`;

  try {
    const response = await apiClient.getVisitors("checked_in");

    if (!response.success || !response.data || response.data.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center py-4 text-muted">
            <i class="fas fa-users fa-2x mb-2 d-block"></i>
            No active visitors
          </td>
        </tr>`;
      return;
    }

    const visitors = response.data;

    tbody.innerHTML = visitors
      .map((visitor) => {
        const fullName = [
          visitor.first_name,
          visitor.second_name,
          visitor.surname,
        ]
          .filter(Boolean)
          .join(" ");

        const cardNumber = visitor.card_id || "N/A";

        const checkInTime = new Date(visitor.check_in_time).toLocaleString(
          "en-GB",
          {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          }
        );

        return `
        <tr>
          <td><strong>${fullName}</strong></td>
          <td>${visitor.phone || "N/A"}</td>
          <td>${visitor.host_name || "N/A"}</td>
          <td><span class="badge bg-primary">${cardNumber}</span></td>
          <td><small>${checkInTime}</small></td>
          <td>
            <button class="btn btn-outline-warning btn-sm" onclick="quickCheckout('${cardNumber}')">
              <i class="fas fa-sign-out-alt"></i> Quick Out
            </button>
          </td>
        </tr>
      `;
      })
      .join("");
  } catch (error) {
    console.error("Failed to load visitors:", error);
    tbody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-danger py-4">
          Failed to load visitors
        </td>
      </tr>`;
  }
}

// Optional: Quick checkout function
window.quickCheckout = async function (cardNumber) {
  if (!confirm(`Check out visitor with card ${cardNumber}?`)) return;

  try {
    const response = await apiClient.quickCheckOutByCard(cardNumber);
    if (response.success) {
      alert("Visitor checked out successfully");
      loadActiveVisitors(); // Refresh table
    } else {
      alert("Checkout failed: " + response.message);
    }
  } catch (err) {
    alert("Error during checkout");
  }
};

// Load when section is shown
window.addEventListener("sectionShown", function (e) {
  if (e.detail === "visitorManagementSection") {
    console.log("Visitor Management section shown → loading visitors");
    loadActiveVisitors();
  }
});

console.log("Visitor Management module ready");
