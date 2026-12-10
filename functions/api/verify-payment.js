import { deliver, getOrderById, markPaid } from '../_lib/orders.js';
import { verifyPaymentSignature } from '../_lib/razorpay.js';
import { isAllowedOrigin, json } from '../_lib/utils.js';

/** POST /api/verify-payment  Called by the browser right after Razorpay Checkout succeeds. */
export async function onRequestPost({ request, env }) {
  if (!isAllowedOrigin(request, env)) return json({ error: 'forbidden' }, 403);

  const body = await request.json().catch(() => null);
  const { orderId, razorpay_order_id: rzpOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = body || {};
  if (!orderId || !rzpOrderId || !paymentId || !signature) return json({ error: 'bad_request' }, 400);

  const order = await getOrderById(env, orderId);
  if (!order || order.rzp_order_id !== rzpOrderId) return json({ error: 'order_not_found' }, 404);

  if (!(await verifyPaymentSignature(env, rzpOrderId, paymentId, signature))) {
    return json({ error: 'invalid_signature' }, 400);
  }

  try {
    const paid = await markPaid(env, rzpOrderId, paymentId);
    // If the buyer came from the Telegram Mini App, the link is DM'd instantly.
    const result = await deliver(env, paid);
    return json({
      ok: true,
      status: paid.status,
      delivered: result === 'sent',
      claimUrl: `https://t.me/${env.BOT_USERNAME}?start=${paid.claim_token}`,
    });
  } catch (error) {
    console.error('verify-payment', error.message);
    // Payment is safe: the webhook or the bot claim flow will still complete delivery.
    return json({ ok: true, delivered: false, claimUrl: `https://t.me/${env.BOT_USERNAME}?start=${order.claim_token}` });
  }
}
