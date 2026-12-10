/**
 * MODAL MANAGEMENT (Escape Key, Backdrop Click, Focus Management)
 */
function openModalElement(modalId) {
  closeAllModals();
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
}

function closeAllModals() {
  ["syllabus-modal", "checkout-modal", "demo-modal"].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add("hidden");
      el.classList.remove("flex");
    }
  });
  document.body.style.overflow = "";
  if (demoTimerInterval) {
    clearInterval(demoTimerInterval);
    demoTimerInterval = null;
  }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeAllModals();
  }
});

["syllabus-modal", "checkout-modal", "demo-modal"].forEach(id => {
  const el = document.getElementById(id);
  if (el) {
    el.addEventListener("click", (e) => {
      if (e.target === el) {
        closeAllModals();
      }
    });
  }
});
