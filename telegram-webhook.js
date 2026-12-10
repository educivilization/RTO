import { bindTelegramUser, deliver, getOrderById, getOrderByToken, refreshPaymentStatus } from '../_lib/orders.js';
import { sendMessage } from '../_lib/telegram.js';
import { safeEqual } from '../_lib/utils.js';

const ok = () => new Response('ok', { status: 200 });

/**
 * POST /api/telegram-webhook
 * Handles "/start <claim_token>" from the "Open Telegram" button shown after payment.
 * Register it once with setWebhook (see docs/SETUP.md).
 */
export async function onRequestPost({ request, env }) {
  const secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';
  if (!safeEqual(secret, env.TELEGRAM_WEBHOOK_SECRET || '')) {
    return new Response('forbidden', { status: 403 });
  }

  const update = await request.json().catch(() => null);
  const message = update?.message;
  if (!message?.text || message.chat?.type !== 'private') return ok();

  const start = message.text.match(/^\/start(?:@\w+)?(?:\s+([\w-]{8,64}))?\s*$/);
  if (!start) {
    await reply(env, message, 'नमस्ते! पेमेंट के बाद चैनल लिंक पाने के लिए वेबसाइट पर "Pay" करें और फिर "Telegram पर जॉइन करें" बटन दबाएं।', siteButton(env));
    return ok();
  }

  try {
    await handleStart(env, message, start[1]);
  } catch (error) {
    console.error('telegram-webhook', error.message);
    await reply(env, message, 'कुछ तकनीकी दिक्कत आई। कृपया 1 मिनट बाद वही बटन दोबारा दबाएं। समस्या बनी रहे तो एडमिन से संपर्क करें।');
  }
  return ok(); // always 200, otherwise Telegram keeps retrying the same update
}

async function handleStart(env, message, token) {
  if (!token) {
    await reply(env, message, 'स्वागत है! 👋\nRSSB टेस्ट सीरीज़ के लिए नीचे दिए बटन से वेबसाइट खोलें।', siteButton(env));
    return;
  }

  let order = await getOrderByToken(env, token);
  if (!order) {
    await reply(env, message, 'यह लिंक वैध नहीं है। कृपया पेमेंट के बाद दिखे बटन से ही बॉट खोलें।');
    return;
  }

  order = await refreshPaymentStatus(env, order);
  if (order.status === 'created') {
    await reply(env, message, 'आपका पेमेंट अभी कन्फर्म नहीं हुआ है। अगर पैसे कट गए हैं तो 1-2 मिनट रुककर वही बटन दोबारा दबाएं।');
    return;
  }

  if (!(await bindTelegramUser(env, order, message.from))) {
    await reply(env, message, 'यह ऑर्डर किसी दूसरे Telegram अकाउंट से जुड़ चुका है। मदद के लिए एडमिन से संपर्क करें।');
    return;
  }

  order = await getOrderById(env, order.id);
  const result = await deliver(env, order, { resend: true });

  if (result === 'limit') {
    await reply(env, message, 'इस ऑर्डर के लिए लिंक भेजने की सीमा पूरी हो चुकी है। कृपया एडमिन से संपर्क करें (Order ID: ' + order.id + ').');
  } else if (result === 'busy') {
    await reply(env, message, 'लिंक तैयार हो रहा है, कुछ सेकंड बाद दोबारा कोशिश करें।');
  }
  // On 'sent', deliver() has already DM'd the invite buttons.
}

const siteButton = (env) => ({
  reply_markup: { inline_keyboard: [[{ text: 'वेबसाइट खोलें', url: env.SITE_URL || 'https://rssbtest.online' }]] },
});

const reply = (env, message, text, extra = {}) => sendMessage(env, message.chat.id, text, extra);
