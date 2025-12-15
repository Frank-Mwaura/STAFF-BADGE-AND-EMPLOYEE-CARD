// ===== TOAST NOTIFICATION SYSTEM =====
// Works with Bootstrap 5 Toasts
// Requires: <div id="toastContainer"></div> in your HTML (added below)

document.addEventListener("DOMContentLoaded", () => {
  // Ensure toast container exists
  if (!document.getElementById("toastContainer")) {
    const container = document.createElement("div");
    container.id = "toastContainer";
    container.className = "toast-container position-fixed top-0 end-0 p-3";
    container.style.zIndex = "9999";
    document.body.appendChild(container);
  }
});

// showToast(title, message, type)
window.showToast = function (title, message, type = "info") {
  const icons = {
    success: "fas fa-check-circle text-success",
    error: "fas fa-times-circle text-danger",
    warning: "fas fa-exclamation-triangle text-warning",
    info: "fas fa-info-circle text-primary"
  };

  const bgClasses = {
    success: "bg-success text-white",
    error: "bg-danger text-white",
    warning: "bg-warning text-dark",
    info: "bg-primary text-white"
  };

  const icon = icons[type] || icons.info;
  const bg = bgClasses[type] || bgClasses.info;
  const toastId = `toast-${Date.now()}`;

  const toastHtml = `
    <div id="${toastId}" class="toast align-items-center border-0 shadow mb-2" role="alert" aria-live="assertive" aria-atomic="true" data-bs-delay="${AppConfig.ui.toastDuration}">
      <div class="d-flex ${bg} rounded">
        <div class="toast-body d-flex align-items-center">
          <i class="${icon} me-2 fs-5"></i>
          <div>
            <div class="fw-semibold">${title}</div>
            <small>${message}</small>
          </div>
        </div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    </div>
  `;

  const container = document.getElementById("toastContainer");
  container.insertAdjacentHTML("beforeend", toastHtml);

  const toastEl = document.getElementById(toastId);
  const toast = new bootstrap.Toast(toastEl);
  toast.show();

  toastEl.addEventListener("hidden.bs.toast", () => toastEl.remove());
};
