import {
  approveManualOrder,
  bindTelegramUser,
  createManualOrder,
  deliver,
  findOpenManualOrder,
  getAwaitingProofOrder,
  getLatestOrderForUser,
  getOrderById,
  getOrderByToken,
  refreshPaymentStatus,
  rejectManualOrder,
  reopenProof,
  submitProof,
} from '../_lib/orders.js';
import { PLANS } from '../_lib/plans.js';
import {
  answerCallbackQuery,
  escapeHtml,
  sendDocument,
  sendMessage,
  sendPhoto,
  setReplyMarkup,
} from '../_lib/telegram.js';
import { safeEqual } from '../_lib/utils.js';

const ok = () => new Response('ok', { status: 200 });

const START_RE = /^\/start(?:@\w+)?(?:\s+([\w-]{8,64}))?\s*$/;
const UTR_RE = /\b\d{12}\b/;

const TEXT = {
  hello:
    'नमस्ते! 👋\nचैनल का लिंक पाने के लिए वेबसाइट पर <b>Buy Now</b> दबाएं, UPI से भुगतान करें और फिर <b>"I Have Paid"</b> बटन से यहाँ आएं।',
  welcome: 'स्वागत है! 👋\nRSSB टेस्ट सीरीज़ के लिए नीचे दिए बटन से वेबसाइट खोलें।',
  error:
    'कुछ तकनीकी दिक्कत आई। कृपया 1 मिनट बाद दोबारा कोशिश करें। समस्या बनी रहे तो एडमिन @rssbtestonline से संपर्क करें।',
  invalidLink: 'यह लिंक वैध नहीं है। कृपया वेबसाइट पर "I Have Paid" बटन से ही बॉट खोलें।',
  pending:
    '⏳ आपका पेमेंट वेरिफिकेशन में है। कृपया इंतज़ार करें, सपोर्ट समय (सुबह 8:00 – रात 10:00 IST) में 15–30 मिनट में आपको लिंक मिल जाएगा।',
  rejected:
    '❌ आपका पिछला पेमेंट वेरिफाई नहीं हो सका। अगर आपने भुगतान किया है तो एडमिन @rssbtestonline से संपर्क करें, या वेबसाइट पर "I Have Paid" बटन से नया स्क्रीनशॉट भेजें।',
  otherAccount: 'यह ऑर्डर किसी दूसरे Telegram अकाउंट से जुड़ चुका है। मदद के लिए एडमिन से संपर्क करें।',
  notPaid:
    'आपका पेमेंट अभी कन्फर्म नहीं हुआ है। अगर पैसे कट गए हैं तो एडमिन @rssbtestonline से संपर्क करें।',
  noOrder:
    'पहले वेबसाइट पर <b>Buy Now</b> दबाकर UPI से भुगतान करें, फिर <b>"I Have Paid"</b> बटन से यहाँ आकर स्क्रीनशॉट भेजें।',
  notImage: 'कृपया पेमेंट का स्क्रीनशॉट फोटो (या PDF) के रूप में भेजें।',
  duplicateUtr:
    'यह UTR / Transaction ID पहले इस्तेमाल हो चुका है। कृपया अपने पेमेंट का सही UTR लिखकर स्क्रीनशॉट दोबारा भेजें, या एडमिन @rssbtestonline से संपर्क करें।',
  received:
    '✅ स्क्रीनशॉट मिल गया! एडमिन आपका पेमेंट वेरिफाई कर रहे हैं।\n\nसपोर्ट समय (सुबह 8:00 – रात 10:00 IST) में <b>15–30 मिनट</b> में चैनल का invite link इसी चैट में मिल जाएगा। रात में किए गए पेमेंट सुबह सबसे पहले एक्टिवेट होते हैं।',
  limit: (id) => `इस ऑर्डर के लिए लिंक भेजने की सीमा पूरी हो चुकी है। कृपया एडमिन से संपर्क करें (Order ID: ${id}).`,
  busy: 'लिंक तैयार हो रहा है, कुछ सेकंड बाद दोबारा कोशिश करें।',
  askProof: (plan) =>
    `🧾 <b>${escapeHtml(plan.title)}</b>\nराशि: <b>₹${plan.amount / 100}</b>\n\n` +
    `अगर आपने ₹${plan.amount / 100} का UPI भुगतान कर दिया है, तो अब यहीं <b>पेमेंट का स्क्रीनशॉट</b> भेजें।\n\n` +
    '• स्क्रीनशॉट के <b>कैप्शन में 12 अंकों का UTR / Transaction ID</b> लिखें (जल्दी वेरिफिकेशन के लिए)\n' +
    '• स्क्रीनशॉट में राशि, तारीख-समय और UPI ID साफ़ दिखनी चाहिए\n\n' +
    'वेरिफिकेशन के बाद आपको चैनल का invite link इसी चैट में मिलेगा।',
  rejectedToBuyer:
    '❌ आपका पेमेंट वेरिफाई नहीं हो सका।\n\nअगर आपने भुगतान किया है तो एडमिन @rssbtestonline से संपर्क करें, या वेबसाइट पर "I Have Paid" बटन से सही स्क्रीनशॉट दोबारा भेजें।',
  resend:
    'ℹ️ लिंक एक्सपायर हो जाए या काम न करे तो नीचे का बटन दबाकर नया लिंक पाएं (अधिकतम 3 बार)।',
};

const siteButton = (env) => ({
  reply_markup: {
    inline_keyboard: [[{ text: 'वेबसाइट खोलें', url: env.SITE_URL || 'https://rssbtest.online' }]],
  },
});

const reply = (env, message, text, extra = {}) => sendMessage(env, message.chat.id, text, extra);

/**
 * POST /api/telegram-webhook
 * - "/start buy_<plan>"  : buyer pressed "I Have Paid" on the site -> bot asks for a screenshot
 * - photo / document      : screenshot goes to the admin with Approve / Reject buttons
 * - callback_query        : the admin pressed Approve / Reject
 * - "/start <claim_token>": buyer asks again for the invite link of an approved order
 * Register it with setWebhook and allowed_updates ["message","callback_query"].
 */
export async function onRequestPost({ request, env }) {
  const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';
  if (!safeEqual(secret, env.TELEGRAM_WEBHOOK_SECRET || '')) {
    return new Response('forbidden', { status: 403 });
  }

  const update = await request.json().catch(() => null);
  try {
    if (update?.callback_query) {
      await handleCallback(env, update.callback_query);
    } else if (update?.message) {
      await handleMessage(env, update.message);
    }
  } catch (error) {
    console.error('telegram-webhook', error.message);
    const message = update?.message;
    if (message?.chat?.type === 'private') {
      await sendMessage(env, message.chat.id, TEXT.error).catch(() => {});
    }
  }
  return ok(); // always 200, otherwise Telegram keeps retrying the same update
}

async function handleMessage(env, message) {
  if (message.chat?.type !== 'private' || !message.from) return;
  if (message.photo?.length || message.document) return handleProof(env, message);
  if (!message.text) return;

  const start = message.text.match(START_RE);
  if (!start) {
    await reply(env, message, TEXT.hello, siteButton(env));
    return;
  }
  const token = start[1];
  if (!token) {
    await reply(env, message, TEXT.welcome, siteButton(env));
  } else if (token.startsWith('buy_')) {
    await handleBuy(env, message, token.slice(4));
  } else {
    await handleClaim(env, message, token);
  }
}

/** Buyer pressed "I Have Paid" on the site. */
async function handleBuy(env, message, planId) {
  const plan = PLANS[planId];
  if (!plan) {
    await reply(env, message, TEXT.invalidLink, siteButton(env));
    return;
  }

  let order = await findOpenManualOrder(env, message.from.id, planId);
  if (order?.status === 'pending_review') {
    await reply(env, message, TEXT.pending);
    return;
  }
  if (!order) order = await createManualOrder(env, planId, message.from);
  await reply(env, message, TEXT.askProof(plan));
}

/** Buyer sent a screenshot (photo or image/PDF document). */
async function handleProof(env, message) {
  const from = message.from;
  const order = await getAwaitingProofOrder(env, from.id);
  if (!order) {
    const latest = await getLatestOrderForUser(env, from.id);
    if (latest?.status === 'pending_review') {
      await reply(env, message, TEXT.pending);
    } else {
      await reply(env, message, TEXT.noOrder, siteButton(env));
    }
    return;
  }

  let kind;
  let fileId;
  if (message.photo?.length) {
    kind = 'photo';
    fileId = message.photo[message.photo.length - 1].file_id; // largest size
  } else if (message.document && /^(image\/|application\/pdf)/.test(message.document.mime_type || '')) {
    kind = 'document';
    fileId = message.document.file_id;
  } else {
    await reply(env, message, TEXT.notImage);
    return;
  }

  const adminId = env.ADMIN_CHAT_ID;
  if (!adminId) {
    console.error('telegram-webhook', 'ADMIN_CHAT_ID is not set');
    await reply(env, message, TEXT.error);
    return;
  }

  const utr = (message.caption || '').match(UTR_RE)?.[0] ?? null;
  const submitted = await submitProof(env, order, utr);
  if (submitted === 'duplicate_utr') {
    await reply(env, message, TEXT.duplicateUtr);
    return;
  }
  if (submitted !== 'ok') {
    await reply(env, message, TEXT.pending);
    return;
  }

  const plan = PLANS[order.plan];
  const fullName = [from.first_name, from.last_name].filter(Boolean).join(' ') || 'Unknown';
  const caption = [
    '🧾 <b>नया पेमेंट वेरिफिकेशन</b>',
    `Order: <code>${order.id}</code>`,
    `Plan: ${escapeHtml(plan.title)}`,
    `Amount: <b>₹${plan.amount / 100}</b>`,
    `User: ${escapeHtml(fullName)}${from.username ? ` (@${escapeHtml(from.username)})` : ''} · ID <code>${from.id}</code>`,
    `UTR: ${utr ? `<code>${utr}</code>` : 'नहीं दिया'}`,
    '',
    '⚠️ पहले अपने बैंक ऐप में देखें कि पूरी राशि आई है, फिर Approve दबाएं।',
  ].join('\n');
  const extra = {
    reply_markup: {
      inline_keyboard: [[
        { text: '✅ Approve', callback_data: `ap:${order.id}` },
        { text: '❌ Reject', callback_data: `rj:${order.id}` },
      ]],
    },
  };

  const sent = kind === 'photo'
    ? await sendPhoto(env, adminId, fileId, caption, extra)
    : await sendDocument(env, adminId, fileId, caption, extra);
  if (!sent.ok) {
    console.error('telegram-webhook', `admin notify failed: ${sent.description}`);
    await reopenProof(env, order.id);
    await reply(env, message, TEXT.error);
    return;
  }

  await reply(env, message, TEXT.received);
}

/** Admin pressed Approve / Reject under a screenshot. */
async function handleCallback(env, query) {
  const answer = (text = '', alert = false) => answerCallbackQuery(env, query.id, text, alert);

  // Only the admin may decide. Anyone else who somehow gets the button is refused.
  if (!env.ADMIN_CHAT_ID || String(query.from?.id) !== String(env.ADMIN_CHAT_ID)) {
    await answer('आप इस बटन का उपयोग नहीं कर सकते।', true);
    return;
  }

  const [action, orderId] = String(query.data || '').split(':');
  if (!['ap', 'rj'].includes(action) || !orderId) {
    await answer();
    return;
  }

  const order = await getOrderById(env, orderId);
  if (!order) {
    await answer('ऑर्डर नहीं मिला।', true);
    return;
  }

  const markDecision = (label) =>
    query.message
      ? setReplyMarkup(env, query.message.chat.id, query.message.message_id, {
          inline_keyboard: [[{ text: label, callback_data: 'noop' }]],
        })
      : null;

  if (action === 'rj') {
    if (!(await rejectManualOrder(env, order.id))) {
      await answer(`पहले ही प्रोसेस हो चुका है (${order.status})`, true);
      return;
    }
    await sendMessage(env, order.telegram_user_id, TEXT.rejectedToBuyer, siteButton(env));
    await markDecision('❌ Rejected');
    await answer('Rejected');
    return;
  }

  // Approve. A previously failed delivery leaves the order at "paid", so pressing Approve again retries it.
  if (order.status === 'pending_review') await approveManualOrder(env, order.id);
  const fresh = await getOrderById(env, order.id);
  if (fresh.status !== 'paid') {
    await answer(`पहले ही प्रोसेस हो चुका है (${fresh.status})`, true);
    return;
  }

  let result;
  try {
    result = await deliver(env, fresh);
  } catch (error) {
    console.error('telegram-webhook', `deliver failed: ${error.message}`);
    await answer(`लिंक भेजने में दिक्कत: ${error.message}. दोबारा Approve दबाकर देखें।`, true);
    return;
  }
  if (result !== 'sent') {
    await answer(`लिंक नहीं भेजा गया (${result}).`, true);
    return;
  }

  await markDecision('✅ Approved');
  await sendMessage(env, fresh.telegram_user_id, TEXT.resend, {
    reply_markup: {
      inline_keyboard: [[{
        text: 'नया लिंक पाएं',
        url: `https://t.me/${env.BOT_USERNAME}?start=${fresh.claim_token}`,
      }]],
    },
  }).catch(() => {});
  await answer('Approved, लिंक भेज दिया।');
}

/** Buyer opened "/start <claim_token>" to get the invite link again. */
async function handleClaim(env, message, token) {
  let order = await getOrderByToken(env, token);
  if (!order) {
    await reply(env, message, TEXT.invalidLink);
    return;
  }

  order = await refreshPaymentStatus(env, order);
  if (order.status === 'awaiting_proof') {
    await reply(env, message, PLANS[order.plan] ? TEXT.askProof(PLANS[order.plan]) : TEXT.noOrder);
    return;
  }
  if (order.status === 'pending_review') {
    await reply(env, message, TEXT.pending);
    return;
  }
  if (order.status === 'rejected') {
    await reply(env, message, TEXT.rejected);
    return;
  }
  if (order.status === 'created') {
    await reply(env, message, TEXT.notPaid);
    return;
  }

  if (!(await bindTelegramUser(env, order, message.from))) {
    await reply(env, message, TEXT.otherAccount);
    return;
  }

  order = await getOrderById(env, order.id);
  const result = await deliver(env, order, { resend: true });

  if (result === 'limit') {
    await reply(env, message, TEXT.limit(order.id));
  } else if (result === 'busy') {
    await reply(env, message, TEXT.busy);
  }
  // On 'sent', deliver() has already DM'd the invite buttons.
}
