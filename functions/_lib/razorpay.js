import { hmacSha256, safeEqual, toHex } from './utils.js';

const API = 'https://api.razorpay.com/v1';

const authHeader = (env) => `Basic ${btoa(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`)}`;

async function call(env, path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { Authorization: authHeader(env), 'content-type': 'application/json' },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Razorpay ${path} failed: ${data?.error?.description || response.status}`);
  }
  return data;
}

export const createRazorpayOrder = (env, { amount, receipt, notes }) =>
  call(env, '/orders', {
    method: 'POST',
    body: JSON.stringify({ amount, currency: 'INR', receipt, notes }),
  });

export const fetchRazorpayOrder = (env, orderId) => call(env, `/orders/${orderId}`);

/** Checkout success signature: HMAC(key_secret, "order_id|payment_id"). */
export async function verifyPaymentSignature(env, orderId, paymentId, signature) {
  const expected = toHex(await hmacSha256(env.RAZORPAY_KEY_SECRET, `${orderId}|${paymentId}`));
  return safeEqual(expected, String(signature || ''));
}

/** Webhook signature: HMAC(webhook_secret, raw_body), sent in X-Razorpay-Signature. */
export async function verifyWebhookSignature(env, rawBody, signature) {
  const expected = toHex(await hmacSha256(env.RAZORPAY_WEBHOOK_SECRET, rawBody));
  return safeEqual(expected, String(signature || ''));
}
