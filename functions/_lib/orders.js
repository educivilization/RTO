import { PLANS, channelsFor } from './plans.js';
import { fetchRazorpayOrder } from './razorpay.js';
import { createInviteLink, sendMessage } from './telegram.js';
import { nowSec } from './utils.js';

export const MAX_SENDS = 3;

const one = (env, sql, ...args) => env.DB.prepare(sql).bind(...args).first();
const run = (env, sql, ...args) => env.DB.prepare(sql).bind(...args).run();

export const getOrderById = (env, id) => one(env, 'SELECT * FROM orders WHERE id = ?', id);
export const getOrderByToken = (env, token) => one(env, 'SELECT * FROM orders WHERE claim_token = ?', token);
export const getOrderByRzpId = (env, id) => one(env, 'SELECT * FROM orders WHERE rzp_order_id = ?', id);

/** created -> paid. Safe to call many times (webhook retries, verify + webhook race). */
export async function markPaid(env, rzpOrderId, paymentId) {
  await run(
    env,
    "UPDATE orders SET status = 'paid', rzp_payment_id = ?, paid_at = ? WHERE rzp_order_id = ? AND status = 'created'",
    paymentId ?? null, nowSec(), rzpOrderId,
  );
  return getOrderByRzpId(env, rzpOrderId);
}

/** If the webhook has not arrived yet, ask Razorpay directly whether the order is paid. */
export async function refreshPaymentStatus(env, order) {
  if (order.status !== 'created') return order;
  try {
    const remote = await fetchRazorpayOrder(env, order.rzp_order_id);
    if (remote.status === 'paid') return markPaid(env, order.rzp_order_id, null);
  } catch (error) {
    console.error('refreshPaymentStatus', error.message);
  }
  return order;
}

/** Links an order to one Telegram account. Returns false if another account already owns it. */
export async function bindTelegramUser(env, order, from) {
  const result = await run(
    env,
    'UPDATE orders SET telegram_user_id = ?, telegram_username = ? WHERE id = ? AND (telegram_user_id IS NULL OR telegram_user_id = ?)',
    from.id, from.username ?? null, order.id, from.id,
  );
  return result.meta.changes > 0;
}

/**
 * Sends one-time invite links to the buyer on Telegram.
 * Returns: 'sent' | 'already' | 'limit' | 'busy' | 'unpaid' | 'no_user'
 */
export async function deliver(env, order, { resend = false } = {}) {
  if (!order.telegram_user_id) return 'no_user';
  if (order.status === 'created') return 'unpaid';

  let previousStatus = order.status;
  if (order.status === 'paid') {
    // Only one request may perform the first delivery (webhook and verify can race).
    const claim = await run(env, "UPDATE orders SET status = 'delivering' WHERE id = ? AND status = 'paid'", order.id);
    if (!claim.meta.changes) return 'busy';
    previousStatus = 'paid';
  } else if (order.status === 'delivered') {
    if (!resend) return 'already';
  } else {
    return 'busy';
  }

  const slot = await run(env, 'UPDATE orders SET sends = sends + 1 WHERE id = ? AND sends < ?', order.id, MAX_SENDS);
  if (!slot.meta.changes) {
    await run(env, 'UPDATE orders SET status = ? WHERE id = ?', previousStatus, order.id);
    return 'limit';
  }

  try {
    const plan = PLANS[order.plan];
    const channels = channelsFor(env, plan);
    if (!channels.length) throw new Error('No channel configured for plan ' + order.plan);

    const keyboard = [];
    for (const [index, channel] of channels.entries()) {
      const url = await createInviteLink(env, channel.id, `${order.id}-${index + 1}`);
      keyboard.push([{ text: `Join: ${channel.label}`, url }]);
    }
    const sent = await sendMessage(
      env,
      order.telegram_user_id,
      '✅ <b>Payment सफल!</b>\n\nनीचे दिए बटन से प्राइवेट चैनल जॉइन करें।\n\n⏳ लिंक <b>1 घंटे</b> के लिए valid है और सिर्फ <b>एक बार</b> इस्तेमाल हो सकता है। समय निकल जाए तो इसी बॉट में अपना claim लिंक दोबारा खोलें।',
      { reply_markup: { inline_keyboard: keyboard } },
    );
    if (!sent.ok) throw new Error(`sendMessage failed: ${sent.description}`);
  } catch (error) {
    await run(env, 'UPDATE orders SET sends = sends - 1, status = ? WHERE id = ?', previousStatus, order.id);
    throw error;
  }

  await run(env, "UPDATE orders SET status = 'delivered', delivered_at = COALESCE(delivered_at, ?) WHERE id = ?", nowSec(), order.id);
  return 'sent';
}
