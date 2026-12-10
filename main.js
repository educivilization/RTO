/**
 * INITIALIZATION & DYNAMIC RENDERING
 */
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("sticky-bar-text").textContent =
    `लॉन्च ऑफर केवल ${APP_CONFIG.offerEndDate} तक मान्य — CET Series ₹${APP_CONFIG.plans["cet-grad-10"].price} | 2027 All-Exams Pass ₹${APP_CONFIG.plans["all-access-49"].price}`;

  document.getElementById("header-tg-link").href = APP_CONFIG.publicChannelUrl;
  document.getElementById("notify-tg-btn").href = APP_CONFIG.publicChannelUrl;
  document.getElementById("footer-tg-link").href = APP_CONFIG.publicChannelUrl;
  document.getElementById("footer-tg-link").textContent = `Telegram Admin (@${APP_CONFIG.adminTelegramUsername})`;

  renderComingSoonGrid();
  renderSyllabusAccordion();
  renderScheduleTable();
  renderFaqAccordion();
});
