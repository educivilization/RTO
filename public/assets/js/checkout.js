/**
 * MODAL 2: OFFLINE CHECKOUT MODAL (3-Layer QR + Copy UPI + Telegram DM)
 */
function openCheckoutModal(planId) {
  const plan = APP_CONFIG.plans[planId] || APP_CONFIG.plans["cet-grad-10"];

  document.getElementById("checkout-modal-title").textContent = plan.title;
  document.getElementById("checkout-amount-badge").textContent = `₹${plan.price}`;
  document.getElementById("checkout-banking-name").textContent = APP_CONFIG.bankingName;
  document.getElementById("checkout-upi-id").textContent = APP_CONFIG.upiId;
  document.getElementById("checkout-banking-notice").innerHTML =
    `बैंकिंग नाम: <strong>${APP_CONFIG.bankingName}</strong> — कृपया पूरे <strong>₹${plan.price}</strong> का भुगतान करें`;

  const encodedMessage = encodeURIComponent(plan.preFilledText);
  const tgUrl = `https://t.me/${APP_CONFIG.botUsername || "rssbtestonline_bot"}?start=buy_${plan.id}`;
  document.getElementById("checkout-telegram-btn").href = tgUrl;

  renderUpiQrCode(plan.price, plan.id);
  setupOnlinePayment(plan);
  openModalElement("checkout-modal");
}

function renderUpiQrCode(amount, planId) {
  const container = document.getElementById("qr-container");
  const downloadBtn = document.getElementById("download-qr-btn");
  container.innerHTML = "";

  const upiPayload = `upi://pay?pa=${encodeURIComponent(APP_CONFIG.upiId)}&pn=${encodeURIComponent(APP_CONFIG.bankingName)}&am=${amount}&cu=INR`;

  try {
    if (typeof qrcode === "function") {
      const qr = qrcode(0, "M");
      qr.addData(upiPayload);
      qr.make();

      const moduleCount = qr.getModuleCount();
      const cellSize = 5;
      const margin = 16;
      const size = moduleCount * cellSize + margin * 2;

      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size + 26;
      const ctx = canvas.getContext("2d");

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#0f172a";
      for (let r = 0; r < moduleCount; r++) {
        for (let c = 0; c < moduleCount; c++) {
          if (qr.isDark(r, c)) {
            ctx.fillRect(margin + c * cellSize, margin + r * cellSize, cellSize, cellSize);
          }
        }
      }

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 12px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`${APP_CONFIG.upiId} | ₹${amount}`, canvas.width / 2, size + 14);

      canvas.className = "w-44 h-auto rounded-lg";
      container.appendChild(canvas);

      downloadBtn.href = canvas.toDataURL("image/png");
      downloadBtn.download = `rssbtest-upi-${planId}-rs${amount}.png`;
    } else {
      throw new Error("QR library unavailable");
    }
  } catch (err) {
    container.innerHTML = `
      <div class="w-44 h-44 flex flex-col items-center justify-center bg-slate-100 rounded-lg p-3 text-center">
        <span class="text-xs font-bold text-slate-800">UPI ID: ${APP_CONFIG.upiId}</span>
        <span class="text-xs text-slate-600 mt-1">सटीक ₹${amount} भुगतान करें</span>
      </div>
    `;
  }
}

function copyUpiId() {
  const btn = document.getElementById("copy-upi-btn");
  const textToCopy = APP_CONFIG.upiId;

  const onSuccess = () => {
    const orig = btn.textContent;
    btn.textContent = "Copied!";
    btn.classList.remove("bg-slate-900");
    btn.classList.add("bg-emerald-600");
    setTimeout(() => {
      btn.textContent = orig;
      btn.classList.remove("bg-emerald-600");
      btn.classList.add("bg-slate-900");
    }, 2000);
  };

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(textToCopy).then(onSuccess).catch(() => fallbackCopyText(textToCopy, onSuccess));
  } else {
    fallbackCopyText(textToCopy, onSuccess);
  }
}

function fallbackCopyText(text, callback) {
  const tempInput = document.createElement("input");
  tempInput.value = text;
  document.body.appendChild(tempInput);
  tempInput.select();
  try {
    document.execCommand("copy");
    if (callback) callback();
  } catch (e) {
    // Silent fail
  }
  document.body.removeChild(tempInput);
}
