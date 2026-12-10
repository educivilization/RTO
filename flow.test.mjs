// End-to-end test of the payment -> Telegram delivery flow using an in-memory SQLite
// database (standing in for D1) and mocked Razorpay / Telegram APIs.
// Run: node --test tests/flow.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHmac } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

import { onRequestPost as createOrder } from '../functions/api/create-order.js';
import { onRequestPost as verifyPayment } from '../functions/api/verify-payment.js';
import { onRequestPost as razorpayWebhook } from '../functions/api/razorpay-webhook.js';
import { onRequestPost as telegramWebhook } from '../functions/api/telegram-webhook.js';

function makeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return {
    prepare(sql) {
      const stmt = db.prepare(sql);
      return {
        bind: (...args) => ({
          first: async () => stmt.get(...args) ?? null,
          run: async () => ({ meta: { changes: Number(stmt.run(...args).changes) } }),
        }),
      };
    },
    raw: db,
  };
}

const env = {
  DB: makeD1(),
  RAZORPAY_KEY_ID: 'rzp_test_abc',
  RAZORPAY_KEY_SECRET: 'key_secret',
  RAZORPAY_WEBHOOK_SECRET: 'wh_secret',
  TELEGRAM_BOT_TOKEN: '111:TOKEN',
  TELEGRAM_WEBHOOK_SECRET: 'tg_secret',
  BOT_USERNAME: 'rssbtestonline_bot',
  CHANNEL_CET_ID: '-1001',
  SITE_URL: 'https://rssbtest.online',
};

const telegramCalls = [];
let razorpayOrderStatus = 'created';
globalThis.fetch = async (url, init = {}) => {
  const body = init.body ? JSON.parse(init.body) : {};
  const respond = (data, status = 200) => new Response(JSON.stringify(data), { status });
  if (String(url).endsWith('/v1/orders') && init.method === 'POST') return respond({ id: 'order_TEST1', status: 'created' });
  if (String(url).includes('/v1/orders/order_TEST1')) return respond({ id: 'order_TEST1', status: razorpayOrderStatus });
  if (String(url).includes('createChatInviteLink')) {
    telegramCalls.push(['invite', body]);
    return respond({ ok: true, result: { invite_link: `https://t.me/+link${telegramCalls.length}` } });
  }
  if (String(url).includes('sendMessage')) {
    telegramCalls.push(['message', body]);
    return respond({ ok: true, result: {} });
  }
  throw new Error('Unexpected fetch ' + url);
};

const req = (path, body, headers = {}) =>
  new Request('https://rssbtest.online' + path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', Origin: 'https://rssbtest.online', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const sign = (secret, msg) => createHmac('sha256', secret).update(msg).digest('hex');
const tgUpdate = (text, id = 777) =>
  req('/api/telegram-webhook', { message: { text, chat: { id, type: 'private' }, from: { id, username: 'buyer' } } },
    { 'X-Telegram-Bot-Api-Secret-Token': 'tg_secret' });

let order;

test('create-order rejects unknown plans and foreign origins', async () => {
  assert.equal((await createOrder({ request: req('/api/create-order', { plan: 'nope' }), env })).status, 400);
  const foreign = req('/api/create-order', { plan: 'cet-grad-10' }, { Origin: 'https://evil.example' });
  assert.equal((await createOrder({ request: foreign, env })).status, 403);
});

test('create-order stores the order using the server-side price', async () => {
  const res = await createOrder({ request: req('/api/create-order', { plan: 'cet-grad-10', amount: 1 }), env });
  order = await res.json();
  assert.equal(res.status, 200);
  assert.equal(order.amount, 1000);
  assert.match(order.claimUrl, /^https:\/\/t\.me\/rssbtestonline_bot\?start=[0-9a-f]{32}$/);
});

test('verify-payment rejects a bad signature', async () => {
  const res = await verifyPayment({
    request: req('/api/verify-payment', { orderId: order.orderId, razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_1', razorpay_signature: 'bad' }),
    env,
  });
  assert.equal(res.status, 400);
});

test('bot says "not paid yet" before payment', async () => {
  const token = order.claimUrl.split('start=')[1];
  telegramCalls.length = 0;
  await telegramWebhook({ request: tgUpdate('/start ' + token), env });
  assert.match(telegramCalls[0][1].text, /कन्फर्म नहीं/);
  assert.equal(telegramCalls.filter((c) => c[0] === 'invite').length, 0);
});

test('verify-payment accepts a valid signature and marks the order paid', async () => {
  const res = await verifyPayment({
    request: req('/api/verify-payment', {
      orderId: order.orderId, razorpay_order_id: 'order_TEST1', razorpay_payment_id: 'pay_1',
      razorpay_signature: sign('key_secret', 'order_TEST1|pay_1'),
    }),
    env,
  });
  const data = await res.json();
  assert.equal(res.status, 200);
  assert.equal(data.status, 'paid');
  assert.equal(data.delivered, false); // Telegram account not known yet
});

test('telegram webhook rejects a wrong secret', async () => {
  const bad = req('/api/telegram-webhook', {}, { 'X-Telegram-Bot-Api-Secret-Token': 'wrong' });
  assert.equal((await telegramWebhook({ request: bad, env })).status, 403);
});

test('/start <token> delivers a one-time invite link', async () => {
  const token = order.claimUrl.split('start=')[1];
  telegramCalls.length = 0;
  await telegramWebhook({ request: tgUpdate('/start ' + token), env });
  const invite = telegramCalls.find((c) => c[0] === 'invite')[1];
  assert.equal(invite.member_limit, 1);
  assert.equal(invite.chat_id, '-1001');
  const message = telegramCalls.find((c) => c[0] === 'message')[1];
  assert.match(message.reply_markup.inline_keyboard[0][0].url, /^https:\/\/t\.me\/\+link/);
  const row = env.DB.raw.prepare('SELECT status, sends, telegram_user_id FROM orders').get();
  assert.deepEqual({ ...row }, { status: 'delivered', sends: 1, telegram_user_id: 777 });
});

test('a different Telegram account cannot claim the same order', async () => {
  const token = order.claimUrl.split('start=')[1];
  telegramCalls.length = 0;
  await telegramWebhook({ request: tgUpdate('/start ' + token, 999), env });
  assert.match(telegramCalls[0][1].text, /दूसरे Telegram/);
  assert.equal(telegramCalls.filter((c) => c[0] === 'invite').length, 0);
});

test('resend is capped at 3 sends', async () => {
  const token = order.claimUrl.split('start=')[1];
  for (let i = 0; i < 3; i += 1) await telegramWebhook({ request: tgUpdate('/start ' + token), env });
  const row = env.DB.raw.prepare('SELECT sends FROM orders').get();
  assert.equal(row.sends, 3);
});

test('webhook: bad signature rejected, valid one is idempotent', async () => {
  const payload = JSON.stringify({
    event: 'order.paid',
    payload: { order: { entity: { id: 'order_TEST1' } }, payment: { entity: { id: 'pay_1', amount: 1000, order_id: 'order_TEST1' } } },
  });
  const bad = req('/api/razorpay-webhook', payload, { 'X-Razorpay-Signature': 'nope' });
  assert.equal((await razorpayWebhook({ request: bad, env })).status, 400);
  const good = () => req('/api/razorpay-webhook', payload, { 'X-Razorpay-Signature': sign('wh_secret', payload) });
  assert.equal((await razorpayWebhook({ request: good(), env })).status, 200);
  assert.equal((await razorpayWebhook({ request: good(), env })).status, 200);
  assert.equal(env.DB.raw.prepare('SELECT status FROM orders').get().status, 'delivered');
});

test('webhook alone can confirm a payment when the browser callback never arrives', async () => {
  razorpayOrderStatus = 'created';
  env.DB.raw.exec('DELETE FROM orders');
  const res = await createOrder({ request: req('/api/create-order', { plan: 'cet-grad-10' }), env });
  const fresh = await res.json();
  razorpayOrderStatus = 'paid'; // Razorpay now reports the order as paid
  telegramCalls.length = 0;
  await telegramWebhook({ request: tgUpdate('/start ' + fresh.claimUrl.split('start=')[1], 555), env });
  assert.equal(telegramCalls.filter((c) => c[0] === 'invite').length, 1);
});
