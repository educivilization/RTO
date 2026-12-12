# RSSB Test Online

Landing site for **rssbtest.online**, a bilingual (Hindi + English) mock test series for the Rajasthan RSSB CET (Graduate level) exam, with OMR-style practice and a free demo test.

The frontend is a static site (plain HTML, CSS and vanilla JavaScript, Tailwind compiled to a committed stylesheet, self-hosted fonts) with no deploy-time build step. Payments and Telegram access are handled by a small serverless backend on **Cloudflare Pages Functions** with a **D1** database.

## Features

- Landing page with pricing cards, offer banner and an exam countdown
- Syllabus and 10-test schedule modal, rendered from data files
- Free demo test with Hindi / bilingual / English toggle, a timer and negative marking (1/3)
- Online checkout with Razorpay, then an automatic one-time invite link to the private Telegram channel (sent by the bot)
- Manual UPI fallback: generated QR code, copy-UPI button and a pre-filled Telegram message
- FAQ and "coming soon" exam sections rendered from data
- Hero OMR practice sheet (tap bubbles: a blank answer costs -0.67, option E costs 0), live exam countdown
- Accessible modals (focus trap, Escape, focus restore) and a `prefers-reduced-motion` fallback

## How the payment flow works

```
Buyer -> Pay Now -> Razorpay Checkout -> /api/verify-payment --+
                          |                                     +-> order marked paid (D1)
                          +-- webhook -> /api/razorpay-webhook -+
Buyer -> "Join on Telegram" -> bot /start <token> -> /api/telegram-webhook
                                   -> createChatInviteLink (single use, 1 hour) -> DM to buyer
```

Prices are defined on the server (`functions/_lib/plans.js`), every webhook is signature-checked, and the order state machine (`created -> paid -> delivering -> delivered`) is idempotent, so retries and races never send duplicate links.

## Project structure

```
.
├── public/                    # Static site (Cloudflare Pages output directory)
│   ├── index.html, 404.html, terms.html, privacy.html, refund.html, contact.html
│   ├── robots.txt, sitemap.xml, site.webmanifest
│   └── assets/
│       ├── css/               # base, components, animations, legal
│       ├── img/               # logo, favicons, Open Graph banner
│       └── js/
│           ├── data/          # config, syllabus, schedule, faqs, coming-soon, demo-questions
│           └── render, modal, syllabus-modal, checkout, payment, demo-test, effects, main
├── functions/                 # Cloudflare Pages Functions (backend)
│   ├── api/                   # create-order, verify-payment, razorpay-webhook, telegram-webhook
│   └── _lib/                  # plans, razorpay, telegram, orders, utils
├── schema.sql                 # D1 database schema
├── tests/flow.test.mjs        # End-to-end tests (mocked Razorpay / Telegram)
├── docs/SETUP.md              # Full deployment guide
└── .dev.vars.example          # Environment variables reference
```

Frontend scripts are plain (non-module) files that share globals, so the load order in `index.html` matters.

## Run locally

Any static file server works:

```bash
python3 -m http.server 8000 --directory public
# open http://localhost:8000
```

The payment API (`/api/*`) only runs on Cloudflare (or `wrangler pages dev`). Without it the checkout falls back to the manual UPI option. An internet connection is needed for the Tailwind CDN, Google Fonts and the QR code library.

Run the backend tests with Node 22+:

```bash
node --test tests/flow.test.mjs
```

## Updating content

| What | File |
| --- | --- |
| Telegram username, UPI ID, displayed prices, offer end date | `public/assets/js/data/config.js` |
| Server-side prices and channel mapping | `functions/_lib/plans.js` |
| Syllabus modules | `public/assets/js/data/syllabus.js` |
| Test schedule | `public/assets/js/data/schedule.js` |
| FAQs | `public/assets/js/data/faqs.js` |
| Upcoming exams | `public/assets/js/data/coming-soon.js` |
| Demo test questions | `public/assets/js/data/demo-questions.js` |
| Exam date for the countdown | `public/assets/js/effects.js` |

## Deployment

The site is deployed on **Cloudflare Pages** (build output directory `public`, no build command). The full step-by-step guide, including Razorpay, Telegram and D1 setup, is in [docs/SETUP.md](docs/SETUP.md).

## Notes

- The Tailwind Play CDN is fine for a small landing page, but Tailwind recommends a compiled build for production. Moving to the Tailwind CLI would replace the CDN script and `tailwind-config.js`.
- Card and UPI details are handled entirely by Razorpay; the backend only stores order, Telegram ID and payment IDs.
- Secrets (Razorpay keys, bot token) live in Cloudflare environment variables, never in the repository.

## Disclaimer

This is an independent educational platform. It is not affiliated with, authorised or endorsed by RSSB / RSMSSB, BSER Ajmer or the Government of Rajasthan.

&copy; 2026-27 rssbtest.online. All rights reserved.

## Design system and tooling

- Tokens and components live in `public/assets/css/design.css` (ink navy, test red, saffron; Khand + Mukta, self-hosted in `assets/fonts`).
- Tailwind utilities used by modals and JS-rendered markup are compiled: after adding new utility classes run `npm run build:css` and commit `public/assets/css/tailwind.css`.
- `npm test` runs the payment-flow tests; `npm run test:e2e` runs the Playwright browser tests (layout at 390/768/1440, OMR sheet, modals, demo test, reduced motion). Set `SHOTS=dir` to save screenshots.
