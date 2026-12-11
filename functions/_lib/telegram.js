import { hmacSha256, nowSec, safeEqual, toHex } from './utils.js';

async function api(env, method, body) {
  const response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  return response.json();
}

export const sendMessage = (env, chatId, text, extra = {}) =>
  api(env, 'sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...extra,
  });

/** Sends a photo (by Telegram file_id) with a caption. */
export const sendPhoto = (env, chatId, photo, caption, extra = {}) =>
  api(env, 'sendPhoto', { chat_id: chatId, photo, caption, parse_mode: 'HTML', ...extra });

/** Sends a document (by Telegram file_id) with a caption. */
export const sendDocument = (env, chatId, document, caption, extra = {}) =>
  api(env, 'sendDocument', { chat_id: chatId, document, caption, parse_mode: 'HTML', ...extra });

/** Stops the loading spinner on an inline button and optionally shows a small message. */
export const answerCallbackQuery = (env, callbackQueryId, text = '', showAlert = false) =>
  api(env, 'answerCallbackQuery', {
    callback_query_id: callbackQueryId,
    text: String(text).slice(0, 190),
    show_alert: showAlert,
  });

/** Replaces the inline buttons under an existing message. */
export const setReplyMarkup = (env, chatId, messageId, replyMarkup) =>
  api(env, 'editMessageReplyMarkup', { chat_id: chatId, message_id: messageId, reply_markup: replyMarkup });

/** Escapes text that is inserted into a parse_mode=HTML message. */
export const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** One-time invite link: valid for 1 hour and usable by a single person. */
export async function createInviteLink(env, chatId, name) {
  const result = await api(env, 'createChatInviteLink', {
    chat_id: chatId,
    name: String(name).slice(0, 32),
    member_limit: 1,
    expire_date: nowSec() + 3600,
  });
  if (!result.ok) throw new Error(`createChatInviteLink failed: ${result.description}`);
  return result.result.invite_link;
}

/**
 * Validates Telegram Mini App `initData` and returns the Telegram user, or null if invalid.
 * https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */
export async function verifyInitData(env, initData, maxAgeSeconds = 86400) {
  if (!initData || typeof initData !== 'string') return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');

  const dataCheckString = [...params.entries()]
    .map(([key, value]) => `${key}=${value}`)
    .sort()
    .join('\n');
  const secretKey = await hmacSha256('WebAppData', env.TELEGRAM_BOT_TOKEN);
  const expected = toHex(await hmacSha256(secretKey, dataCheckString));
  if (!safeEqual(expected, hash)) return null;

  const authDate = Number(params.get('auth_date'));
  if (!authDate || nowSec() - authDate > maxAgeSeconds) return null;

  try {
    const user = JSON.parse(params.get('user'));
    return user?.id ? user : null;
  } catch {
    return null;
  }
}
