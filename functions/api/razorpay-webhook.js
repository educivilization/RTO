import { deliver, getOrderByRzpId, markPaid } from '../_lib/orders.js';
import { verifyWebhookSignature } from '../_lib/razorpay.js';

/**
 * POST /api/razorpay-webhook
 * Safety net: confirms payments even if the buyer closed the tab before the browser callback.
 * Enable the events `order.paid` and `payment.captured` in the Razorpay dashboard.
 */
export async function onRequestPost({ request, env }) {
  const raw = new Uint8Array(await request.arrayBuffer());
  const signature = request.headers.get('X-Razorpay-Signature');
  if (!(await verifyWebhookSignature(env, raw, signature))) {
    return new Response('invalid signature', { status: 400 });
  }

  const event = JSON.parse(new TextDecoder().decode(raw));
  const payment = event?.payload?.payment?.entity;
  const rzpOrderId = event?.payload?.order?.entity?.id ?? payment?.order_id;

  if (!['order.paid', 'payment.captured'].includes(event.event) || !rzpOrderId) {
    return new Response('ignored', { status: 200 });
  }

  try {
    const existing = await getOrderByRzpId(env, rzpOrderId);
    if (!existing) return new Response('unknown order', { status: 200 });
    if (payment?.amount && payment.amount !== existing.amount) {
      console.error('amount mismatch', rzpOrderId, payment.amount, existing.amount);
      return new Response('amount mismatch', { status: 200 });
    }

    const paid = await markPaid(env, rzpOrderId, payment?.id);
    await deliver(env, paid); // sends the link only if the Telegram account is already known
    return new Response('ok', { status: 200 });
  } catch (error) {
    console.error('razorpay-webhook', error.message);
    return new Response('retry', { status: 500 }); // Razorpay will retry
  }
}
