// assets/js/security/blacklist.js - TABLE ONLY (like quick-return)

let blacklistData = [];

window.loadBlacklistTable = async function () {
  const tbody = document.getElementById("blacklistTableBody");
  const badge = document.getElementById("blacklistCountBadge");

  if (!tbody || !badge) return;

  tbody.innerHTML = `
    <tr>
      <td colspan="8" class="text-center py-5">
        <div class="spinner-border text-danger"></div>
        <p class="mt-2">Loading...</p>
      </td>
    </tr>`;

  try {
    const response = await apiClient.getBlacklist();
    if (!response.success) throw new Error("Failed");

    blacklistData = response.data || [];

    if (blacklistData.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="text-center py-5 text-muted">
            <i class="fas fa-shield-alt fa-3x mb-3"></i>
            <p>No blacklisted persons</p>
          </td>
        </tr>`;
      badge.textContent = "0";
      return;
    }

    tbody.innerHTML = blacklistData
      .map((item) => {
        const name = [item.first_name, item.second_name, item.surname]
          .filter(Boolean)
          .join(" ");
        const status =
          item.status === "active"
            ? '<span class="badge bg-danger">Active</span>'
            : '<span class="badge bg-secondary">Removed</span>';

        return `
        <tr>
          <td><small>${item.id_type || "N/A"}</small></td>
          <td><code>${item.id_number || "N/A"}</code></td>
          <td><strong>${name}</strong></td>
          <td>${item.phone || "N/A"}</td>
          <td><span class="badge bg-dark">${item.reason || "N/A"}</span></td>
          <td><small>${new Date(
            item.date_added || item.created_at
          ).toLocaleDateString("en-GB")}</small></td>
          <td>${status}</td>
          <td>
            <button class="btn btn-outline-primary btn-sm me-1" onclick="alert('Name: ${name}\\nID: ${
          item.id_number
        }\\nReason: ${item.reason}\\nNotes: ${
          item.notes || "None"
        }')" title="View">
              <i class="fas fa-eye"></i>
            </button>
            ${
              item.status === "active"
                ? `<button class="btn btn-outline-success btn-sm me-1" onclick="removeFromBlacklist('${item.id}')" title="Remove">
                <i class="fas fa-user-check"></i>
              </button>`
                : ""
            }
            <button class="btn btn-outline-danger btn-sm" onclick="deleteBlacklistRecord('${
              item.id
            }')" title="Delete">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        </tr>`;
      })
      .join("");

    const active = blacklistData.filter((i) => i.status === "active").length;
    badge.textContent = `${blacklistData.length} (${active} Active)`;
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center text-danger py-5">Load failed</td></tr>`;
    badge.textContent = "Error";
  }
};

async function removeFromBlacklist(id) {
  if (!confirm("Remove from blacklist? They can visit again.")) return;
  const reason = prompt("Reason for removal:");
  if (!reason) return;

  try {
    const res = await apiClient.removeFromBlacklist(id, reason);
    if (res.success) {
      showToast("Success", "Removed from blacklist", "success");
      window.loadBlacklistTable();
    }
  } catch (e) {
    showToast("Error", "Failed", "error");
  }
}

async function deleteBlacklistRecord(id) {
  if (!confirm("PERMANENTLY DELETE? Cannot undo!")) return;
  if (!confirm("Really sure?")) return;

  try {
    const token = localStorage.getItem("token");
    const res = await fetch(`/api/blacklist/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ removalReason: "Permanent delete" }),
    });
    const data = await res.json();
    if (data.success) {
      showToast("Success", "Deleted permanently", "success");
      window.loadBlacklistTable();
    }
  } catch (e) {
    showToast("Error", "Delete failed", "error");
  }
}

// Load when modal opens
window.addEventListener("modalOpened", (e) => {
  if (e.detail === "blacklistModal") {
    console.log("Opening blacklist → loading table");
    window.loadBlacklistTable();
  }
});

console.log("Blacklist table module ready");
