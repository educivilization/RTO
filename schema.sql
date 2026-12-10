-- Cloudflare D1 schema. Run once in: Workers & Pages > D1 > your database > Console.
CREATE TABLE IF NOT EXISTS orders (
  id                TEXT PRIMARY KEY,                -- our order id (ord_xxx)
  rzp_order_id      TEXT NOT NULL UNIQUE,            -- Razorpay order id (order_xxx)
  rzp_payment_id    TEXT,
  plan              TEXT NOT NULL,
  amount            INTEGER NOT NULL,                -- in paise
  status            TEXT NOT NULL DEFAULT 'created', -- created | paid | delivering | delivered
  claim_token       TEXT NOT NULL UNIQUE,            -- used in t.me/<bot>?start=<token>
  telegram_user_id  INTEGER,
  telegram_username TEXT,
  sends             INTEGER NOT NULL DEFAULT 0,      -- how many times invite links were sent
  created_at        INTEGER NOT NULL,
  paid_at           INTEGER,
  delivered_at      INTEGER
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_telegram_user ON orders (telegram_user_id);
