/**
 * MODAL MANAGEMENT: Escape, backdrop click, focus move, Tab trap and focus restore.
 */
let modalOpener = null;
const MODAL_IDS = ["syllabus-modal", "checkout-modal", "demo-modal"];
const FOCUSABLE = 'a[href],button:not([disabled]),input,select,textarea,summary,[tabindex]:not([tabindex="-1"])';

function openModalElement(modalId) {
  modalOpener = document.activeElement;
  closeAllModals(true);
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.remove("hidden");
  modal.classList.add("flex");
  document.body.style.overflow = "hidden";
  const first = modal.querySelector(FOCUSABLE);
  if (first) first.focus({ preventScroll: true });
}

function closeAllModals(keepOpener) {
  MODAL_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.classList.add("hidden"); el.classList.remove("flex"); }
  });
  document.body.style.overflow = "";
  if (typeof demoTimerInterval !== "undefined" && demoTimerInterval) {
    clearInterval(demoTimerInterval);
    demoTimerInterval = null;
  }
  if (keepOpener !== true && modalOpener && modalOpener.focus) { modalOpener.focus({ preventScroll: true }); modalOpener = null; }
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeAllModals();
  if (e.key !== "Tab") return;
  const open = MODAL_IDS.map(id => document.getElementById(id)).find(el => el && !el.classList.contains("hidden"));
  if (!open) return;
  const items = [...open.querySelectorAll(FOCUSABLE)].filter(el => el.offsetParent !== null);
  if (!items.length) return;
  const a = items[0], z = items[items.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
  else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
});

MODAL_IDS.forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener("click", (e) => { if (e.target === el) closeAllModals(); });
});
