// assets/js/visitors/blacklist-form.js - FINAL WORKING VERSION (using alert instead of showToast)

console.log("Blacklist form module loaded - waiting for modal");

let addBtnAttached = false;

function attachBlacklistFormHandlers() {
  if (addBtnAttached) return; // Prevent double attachment

  const addBtn = document.getElementById("addToBlacklistBtn");
  const clearBtn = document.getElementById("clearBlacklistFormBtn");

  if (!addBtn) {
    console.warn("Add to Blacklist button not found yet");
    return;
  }

  console.log("Add to Blacklist button found and handlers attached!");

  addBtn.addEventListener("click", async function () {
    const fullName = document.getElementById("blFullName")?.value.trim() || "";
    const idNumber = document.getElementById("blIdNumber")?.value.trim() || "";
    const idType = document.getElementById("blIdType")?.value || "";
    const phone = document.getElementById("blPhone")?.value.trim() || null;
    const reason = document.getElementById("blReason")?.value || "";
    const notes = document.getElementById("blNotes")?.value.trim() || null;

    if (!fullName || !idNumber || !idType || !reason) {
      alert("Please fill all required fields (*)");
      return;
    }

    const nameParts = fullName.split(" ").filter(Boolean);
    const first_name = nameParts[0];
    const surname = nameParts[nameParts.length - 1];
    const second_name = nameParts.slice(1, -1).join(" ") || null;

    const payload = {
      first_name,
      second_name,
      surname,
      full_name: fullName,
      id_type: idType,
      id_number: idNumber,
      phone,
      reason,
      notes,
      incident_date: new Date().toISOString().split("T")[0],
    };

    addBtn.disabled = true;
    addBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Adding...';

    try {
      const response = await apiClient.addToBlacklist(payload);

      if (response.success) {
        alert(`Success! ${fullName} has been added to the blacklist.`);

        // Clear form
        document.getElementById("blFullName").value = "";
        document.getElementById("blIdNumber").value = "";
        document.getElementById("blIdType").value = "";
        document.getElementById("blPhone").value = "";
        document.getElementById("blReason").value = "";
        document.getElementById("blNotes").value = "";

        // Refresh table
        if (typeof window.loadBlacklistTable === "function") {
          window.loadBlacklistTable();
        }
      } else {
        throw new Error(response.message || "Failed to add to blacklist");
      }
    } catch (err) {
      console.error("Add error:", err);
      alert("Error: " + (err.message || "Failed to add to blacklist"));
    } finally {
      addBtn.disabled = false;
      addBtn.innerHTML = '<i class="fas fa-ban me-2"></i>Add to Blacklist';
    }
  });

  // Clear button
  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      document.getElementById("blFullName").value = "";
      document.getElementById("blIdNumber").value = "";
      document.getElementById("blIdType").value = "";
      document.getElementById("blPhone").value = "";
      document.getElementById("blReason").value = "";
      document.getElementById("blNotes").value = "";
      alert("Form cleared");
    });
  }

  addBtnAttached = true;
}

// Attach when modal opens
window.addEventListener("modalOpened", function (e) {
  if (e.detail === "blacklistModal") {
    console.log("Blacklist modal opened → attaching form handlers");
    setTimeout(attachBlacklistFormHandlers, 150); // Slight delay to ensure DOM is ready
  }
});

// Fallback: try attaching immediately (in case modal is already open)
attachBlacklistFormHandlers();

console.log("Blacklist form module ready (using alert)");
