import { PLANS, channelsFor } from '../_lib/plans.js';
import { createRazorpayOrder } from '../_lib/razorpay.js';
import { verifyInitData } from '../_lib/telegram.js';
import { isAllowedOrigin, json, nowSec, randomToken } from '../_lib/utils.js';

/** POST /api/create-order  { plan, initData? }  ->  Razorpay order + Telegram claim link */
export async function onRequestPost({ request, env }) {
  if (!isAllowedOrigin(request, env)) return json({ error: 'forbidden' }, 403);

  const body = await request.json().catch(() => null);
  const plan = PLANS[body?.plan];
  if (!plan) return json({ error: 'unknown_plan' }, 400);
  if (!channelsFor(env, plan).length) return json({ error: 'not_configured' }, 503);

  // When the site is opened inside the Telegram bot (Mini App) we already know who the buyer is.
  const telegramUser = await verifyInitData(env, body.initData);

  const id = `ord_${randomToken(8)}`;
  const claimToken = randomToken(16);

  try {
    const rzpOrder = await createRazorpayOrder(env, {
      amount: plan.amount,
      receipt: id,
      notes: { plan: body.plan, order: id },
    });

    await env.DB.prepare(
      `INSERT INTO orders (id, rzp_order_id, plan, amount, status, claim_token, telegram_user_id, telegram_username, created_at)
       VALUES (?, ?, ?, ?, 'created', ?, ?, ?, ?)`,
    ).bind(
      id, rzpOrder.id, body.plan, plan.amount, claimToken,
      telegramUser?.id ?? null, telegramUser?.username ?? null, nowSec(),
    ).run();

    return json({
      orderId: id,
      rzpOrderId: rzpOrder.id,
      keyId: env.RAZORPAY_KEY_ID,
      amount: plan.amount,
      currency: 'INR',
      title: plan.title,
      claimUrl: `https://t.me/${env.BOT_USERNAME}?start=${claimToken}`,
      telegramLinked: Boolean(telegramUser),
    });
  } catch (error) {
    console.error('create-order', error.message);
    return json({ error: 'order_failed', detail: String(error.message) }, 502);
  }
}
