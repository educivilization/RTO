/**
 * Online payment: Razorpay Checkout + automatic Telegram channel access.
 * Server side lives in /functions (create-order, verify-payment, webhooks).
 */
const PAYMENT_API = {
  createOrder: "/api/create-order",
  verify: "/api/verify-payment",
};
const LAST_ORDER_KEY = "rssb:lastOrder";

let currentPlan = null;
let razorpayScript = null;

function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  if (!razorpayScript) {
    razorpayScript = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.onload = resolve;
      script.onerror = () => {
        razorpayScript = null;
        reject(new Error("checkout script failed to load"));
      };
      document.head.appendChild(script);
    });
  }
  return razorpayScript;
}

function readLastOrder(planId) {
  try {
    const saved = JSON.parse(localStorage.getItem(LAST_ORDER_KEY) || "null");
    const fresh = saved && Date.now() - saved.at < 7 * 24 * 3600 * 1000;
    return fresh && saved.plan === planId ? saved : null;
  } catch (error) {
    return null;
  }
}

function showPaymentError(message) {
  const el = document.getElementById("online-pay-error");
  el.textContent = message;
  el.classList.remove("hidden");
}

/** Called every time the checkout modal opens. */
function setupOnlinePayment(plan) {
  currentPlan = plan;
  const block = document.getElementById("online-pay-block");
  const manual = document.getElementById("manual-pay");
  if (!block) return;

  if (APP_CONFIG.onlinePayment === false) {
    block.classList.add("hidden");
    manual.open = true;
    return;
  }

  block.classList.remove("hidden");
  manual.open = false;
  document.getElementById("online-pay-form").classList.remove("hidden");
  document.getElementById("online-pay-success").classList.add("hidden");
  document.getElementById("online-pay-error").classList.add("hidden");
  document.getElementById("online-pay-label").textContent = `Pay ₹${plan.price} securely`;
  document.getElementById("online-pay-btn").disabled = false;

  const resume = document.getElementById("online-resume");
  const last = readLastOrder(plan.id);
  resume.classList.toggle("hidden", !last);
  if (last) resume.href = last.claimUrl;
}

async function startOnlinePayment() {
  const button = document.getElementById("online-pay-btn");
  const label = document.getElementById("online-pay-label");
  const original = label.textContent;
  document.getElementById("online-pay-error").classList.add("hidden");
  button.disabled = true;
  label.textContent = "थोड़ा रुकें...";

  try {
    await loadRazorpay();
    const response = await fetch(PAYMENT_API.createOrder, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        plan: currentPlan.id,
        initData: window.Telegram?.WebApp?.initData || "",
      }),
    });
    if (!response.ok) throw new Error(`create-order ${response.status}`);
    const order = await response.json();

    const checkout = new Razorpay({
      key: order.keyId,
      order_id: order.rzpOrderId,
      amount: order.amount,
      currency: order.currency,
      name: "rssbtest.online",
      description: order.title,
      theme: { color: "#0f172a" },
      handler: (result) => confirmPayment(order, result),
      modal: {
        ondismiss: () => {
          button.disabled = false;
          label.textContent = original;
        },
      },
    });
    checkout.on("payment.failed", () => {
      showPaymentError("पेमेंट पूरा नहीं हुआ। कृपया दोबारा कोशिश करें।");
      button.disabled = false;
      label.textContent = original;
    });
    checkout.open();
  } catch (error) {
    console.error(error);
    showPaymentError("ऑनलाइन पेमेंट अभी उपलब्ध नहीं है। नीचे दिए Manual UPI से भुगतान करें।");
    document.getElementById("manual-pay").open = true;
    button.disabled = false;
    label.textContent = original;
  }
}

async function confirmPayment(order, result) {
  let claimUrl = order.claimUrl;
  let delivered = false;
  try {
    const response = await fetch(PAYMENT_API.verify, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderId: order.orderId, ...result }),
    });
    if (response.ok) {
      const data = await response.json();
      claimUrl = data.claimUrl || claimUrl;
      delivered = Boolean(data.delivered);
    }
  } catch (error) {
    console.error(error); // The webhook will still confirm the payment.
  }

  try {
    localStorage.setItem(LAST_ORDER_KEY, JSON.stringify({ plan: currentPlan.id, claimUrl, at: Date.now() }));
  } catch (error) {
    /* storage can be unavailable in private mode */
  }

  document.getElementById("online-pay-form").classList.add("hidden");
  document.getElementById("online-pay-success").classList.remove("hidden");
  document.getElementById("online-claim-btn").href = claimUrl;
  document.getElementById("online-order-id").textContent = order.orderId;
  document.getElementById("online-success-text").textContent = delivered
    ? "बॉट ने आपको चैनल का invite link Telegram पर भेज दिया है। चैट चेक करें। न मिले तो नीचे का बटन दबाएं।"
    : "नीचे का बटन दबाकर Telegram बॉट खोलें और Start दबाएं। बॉट तुरंत आपको प्राइवेट चैनल का invite link भेज देगा।";
}

if (window.Telegram?.WebApp) {
  window.Telegram.WebApp.ready();
  window.Telegram.WebApp.expand();
}
