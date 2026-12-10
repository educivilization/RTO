# Setup guide: Cloudflare + Razorpay + Telegram (0 to 100%)

Is guide ke end tak aapki site Cloudflare par live hogi, aur payment hote hi buyer ko private Telegram channel ka invite link bot se mil jayega.

```
Buyer ──Pay Now──▶ Razorpay Checkout ──success──▶ /api/verify-payment ─┐
                         │                                              ├─▶ order = paid (D1)
                         └──── webhook ──▶ /api/razorpay-webhook ───────┘
Buyer ──"Telegram par join karo"──▶ Bot /start <token> ──▶ /api/telegram-webhook
                                      └─▶ createChatInviteLink (1 use, 1 hour) ──▶ DM to buyer
```

Bot kisi ko channel me seedha add nahi kar sakta. Wo ek-baar-wala invite link bhejta hai, buyer us par tap karke join karta hai.

**Kya chahiye:** GitHub repo (ho chuka), Cloudflare account (free), Razorpay account, Telegram bot (`@rssbtestonline_bot`), aur ek private channel.

Cloudflare/Razorpay ke menu ke naam kabhi-kabhi badal jate hain. Agar koi option thoda alag dikhe to usi jaisa naam dhundo.

---

## Step 1. Code GitHub par daalo

1. Is repo ki saari files apne GitHub repo me upload/push karo (purani files replace ho jayengi).
2. Folder structure aisa hona chahiye: `public/` (website), `functions/` (backend), `schema.sql`, `docs/`.
3. `.dev.vars` ya koi bhi secret kabhi commit mat karna (`.gitignore` me already hai).

## Step 2. Cloudflare Pages par deploy

1. [dash.cloudflare.com](https://dash.cloudflare.com) par login karo.
2. **Workers & Pages → Create → Pages → Connect to Git** chuno, GitHub authorize karo, apna repo select karo.
3. Build settings:
   - **Framework preset:** None
   - **Build command:** khali chhod do
   - **Build output directory:** `public`
4. **Save and Deploy**. Kuch minute me `https://<project>.pages.dev` mil jayega, site khol ke check karo.

> `functions/` folder repo ke root me hona zaroori hai (output folder ke andar nahi). Cloudflare use apne aap pehchan leta hai.

## Step 3. Domain jodo

1. Pages project → **Custom domains → Set up a custom domain** → `rssbtest.online`.
2. Domain agar Cloudflare par hai to DNS apne aap ban jata hai. Kahin aur hai to Cloudflare jo CNAME/nameserver bataye wo wahan set karo.
3. HTTPS certificate apne aap lag jata hai (kuch minute lag sakte hain).

## Step 4. Database (D1) banao

1. **Workers & Pages → D1 SQL database → Create database**. Naam: `rssbtest-db`.
2. Database kholo → **Console** tab → `schema.sql` ka poora content paste karo → **Execute**.
3. Pages project → **Settings → Bindings → Add → D1 database**:
   - **Variable name:** `DB` (exactly yahi)
   - **D1 database:** `rssbtest-db`
4. Save karo (Production me; chaho to Preview me bhi).

## Step 5. Telegram setup

1. **Private channel banao** (Channel type: Private). Agar All-Exams plan alag channel ke saath dena hai to dusra channel bhi banao.
2. Channel → **Administrators → Add Administrator** → `@rssbtestonline_bot` select karo. Sirf **Invite Users via Link** permission on rakho, baaki sab off.
3. **Channel ID nikalo:** browser me [web.telegram.org/k](https://web.telegram.org/k) kholo, apna channel open karo. Address bar me kuch aisa dikhega `#-1001234567890`. Ye poora number (`-100` ke saath) aapka channel ID hai.
4. **Bot token:** Telegram me `@BotFather` → `/mybots` → apna bot → **API Token**. Isko kisi ke saath share mat karo.
5. **Webhook secret banao:** koi lamba random text (sirf `A-Z a-z 0-9 _ -`), jaise password manager se ya `openssl rand -hex 24`.

## Step 6. Razorpay account

1. [razorpay.com](https://razorpay.com) par sign up karo.
2. **Test Mode** me hi shuru karo (dashboard ke top par toggle). Test mode me kisi KYC ki zaroorat nahi.
3. **Account & Settings → API Keys → Generate Test Key.** `Key ID` aur `Key Secret` copy karo (secret sirf ek baar dikhta hai).
4. **Payment capture Automatic** rakho (Settings me Payment Capture option). Isse `order.paid` event tabhi aata hai jab payment capture ho jaye.
5. **Webhook:** Account & Settings → **Webhooks → Add New Webhook**
   - **URL:** `https://rssbtest.online/api/razorpay-webhook`
   - **Secret:** koi alag lamba random text (ye Step 5 wale se alag rakho)
   - **Events:** `order.paid` aur `payment.captured`
6. **Live ke liye KYC:** Dashboard me Activation form bharo (PAN, bank account, business details, website URL). Razorpay website par policy pages dekhta hai, isliye `terms.html`, `privacy.html`, `refund.html`, `contact.html` bana diye gaye hain. **`public/contact.html` me apna real email daalo** (abhi `your-email@example.com` placeholder hai) aur policy pages ek baar padh lo.
7. Fees ke liye Razorpay ka current pricing page dekho. ₹10 jaise chhote amount par percentage fee aur GST lagta hai.

## Step 7. Cloudflare me keys daalo

Pages project → **Settings → Variables and Secrets → Add** (Production). Secret wale ko type **Secret** rakho.

| Name | Value | Type |
| --- | --- | --- |
| `RAZORPAY_KEY_ID` | `rzp_test_...` | Text |
| `RAZORPAY_KEY_SECRET` | Step 6 ka Key Secret | Secret |
| `RAZORPAY_WEBHOOK_SECRET` | Step 6 ka webhook secret | Secret |
| `TELEGRAM_BOT_TOKEN` | BotFather wala token | Secret |
| `TELEGRAM_WEBHOOK_SECRET` | Step 5 ka secret | Secret |
| `BOT_USERNAME` | `rssbtestonline_bot` (bina `@` ke) | Text |
| `CHANNEL_CET_ID` | `-100...` (CET channel) | Text |
| `CHANNEL_ALL_ID` | `-100...` (All-Exams channel, optional) | Text |
| `SITE_URL` | `https://rssbtest.online` | Text |

Phir **Deployments → latest deployment → Retry deployment** (ya koi chhota commit push karo), taaki naye variables aur D1 binding active ho jayein.

**Zaroori setting:** Pages project → **Settings → Functions** me daily limit ke baad ka behaviour **Fail closed** kar do. Free plan me 100,000 requests/day milte hain. Default "fail open" me limit ke baad function bypass ho jata hai, jo payment jaise kaam ke liye theek nahi.

## Step 8. Telegram bot ka webhook set karo

Browser me ye URL kholo (apne values daalkar, `<...>` hata ke):

```
https://api.telegram.org/bot<BOT_TOKEN>/setWebhook?url=https://rssbtest.online/api/telegram-webhook&secret_token=<TELEGRAM_WEBHOOK_SECRET>&allowed_updates=["message"]
```

`{"ok":true,"result":true,...}` aana chahiye. Check karne ke liye `.../getWebhookInfo` kholo. `url` sahi dikhna chahiye aur `last_error_message` khali.

Bot ka Menu Button (jisme site khulti hai) BotFather → **Bot Settings → Menu Button** me already set hai. Isi se bot ke andar se bhi kharidari hoti hai.

## Step 9. Test mode me poora flow chalao

1. Site kholo → plan ke **Buy** par tap karo → **Pay ₹10 securely**.
2. Razorpay test checkout me:
   - **UPI:** `success@razorpay` (fail karne ke liye `failure@razorpay`)
   - **Card:** `5267 3181 8797 5449`, koi bhi future expiry, koi bhi CVV
3. Success ke baad **"Telegram पर चैनल जॉइन करें"** dikhega. Tap karo, bot me **Start** dabao.
4. Bot ek message bhejega jisme channel join ka button hoga. Tap karke join karo.
5. D1 Console me check karo:
   ```sql
   SELECT id, plan, status, sends, telegram_username FROM orders ORDER BY created_at DESC LIMIT 5;
   ```
   `status` = `delivered` aana chahiye.
6. Ye bhi test karo: tab band karke Razorpay webhook se payment confirm hona, aur bot ke andar (Menu Button) se kharidna.

Test mode me bot **asli** invite link banata hai, to apne hi Telegram account se test karo.

## Step 10. Live jao

1. Razorpay activation approve hone par **Live Mode** me jao.
2. **Live API Key** generate karo, aur Live mode me **dobara webhook banao** (test aur live ke webhooks alag hote hain, naya secret rakho).
3. Cloudflare me `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` live values se badlo, aur redeploy karo.
4. Khud ek asli ₹10 payment karke poora flow ek baar dekho, phir Razorpay dashboard se uska refund kar do.
5. Purana manual UPI flow site me backup ke taur par bana rahega. Sirf online payment dikhana ho to `public/assets/js/data/config.js` me `onlinePayment: true` rakho. Agar kabhi online payment band karna ho, use `false` kar do, tab sirf manual UPI dikhega.

---

## Roz ka kaam

**Order dekhna**

```sql
SELECT id, plan, amount/100.0 AS rupees, status, telegram_username, sends,
       datetime(created_at,'unixepoch','+5 hours','+30 minutes') AS created_ist
FROM orders ORDER BY created_at DESC LIMIT 20;
```

**Koi bole "paise kat gaye, link nahi mila"**

1. Usse Order ID maango (payment success screen par dikhti hai) ya Razorpay payment ID.
2. `SELECT * FROM orders WHERE id = 'ord_xxx';` chalao.
3. `status = 'created'` aur Razorpay me paid hai: user bot me wahi claim button dobara dabaye, bot Razorpay se khud check kar leta hai.
4. `sends = 3`: limit poori ho gayi. Reset karo: `UPDATE orders SET sends = 0 WHERE id = 'ord_xxx';`
5. Galat Telegram account se bind ho gaya: `UPDATE orders SET telegram_user_id = NULL, sends = 0 WHERE id = 'ord_xxx';`

**Price badalna:** `functions/_lib/plans.js` (paise me, server ka price) **aur** `public/assets/js/data/config.js` (site par dikhne wala price), dono me badlo.

**Naya plan jodna:** `plans.js` me entry daalo, `config.js` me plan card/config daalo, aur zaroorat ho to naya channel ID variable banao.

## Security checklist

- Bot token ya Razorpay secret kabhi GitHub, screenshot ya chat me share na karo. Leak ho jaye to BotFather me `/revoke` karo aur Razorpay me key regenerate karo.
- Price server (`plans.js`) se aata hai, browser se nahi, isliye koi amount badal nahi sakta.
- Har webhook ka signature verify hota hai (Razorpay HMAC, Telegram secret header).
- Cloudflare **Security → WAF → Rate limiting rules** me `/api/create-order` par limit lagao (jaise ek IP se 5 requests / 10 seconds) taaki koi fake orders ka spam na kare.
- Expiry-based removal (All-Access ke liye) abhi automatic nahi hai. Chaho to baad me scheduled job se jodi ja sakti hai.

## Local testing (optional)

```bash
node --test tests/flow.test.mjs   # Node 22+: payment aur delivery flow ke automated tests
```

Ye tests in-memory database aur mock Razorpay/Telegram se poora flow check karte hain (invalid signature, double webhook, wrong Telegram account, resend limit).

## Dikkat aaye to

| Problem | Karan / Solution |
| --- | --- |
| Pay button par "ऑनलाइन पेमेंट उपलब्ध नहीं" | `/api/create-order` fail ho raha hai. Variables, D1 binding (`DB`) aur redeploy check karo. Cloudflare **Functions → Real-time logs** me error dikhega. |
| `not_configured` error | `CHANNEL_CET_ID` set nahi hai. |
| Bot link nahi bhejta | Bot channel me admin hai? "Invite Users via Link" on hai? Channel ID `-100` ke saath hai? |
| Telegram webhook error | `getWebhookInfo` kholo. `secret_token` Cloudflare ke `TELEGRAM_WEBHOOK_SECRET` se match hona chahiye. |
| Razorpay webhook fail | Webhook secret match karo. Test aur Live ke webhook alag hain. Razorpay dashboard me delivery logs dekho. |
| "यह ऑर्डर किसी दूसरे अकाउंट से जुड़ चुका है" | User ne alag account se claim kiya. Upar wala `telegram_user_id = NULL` reset use karo. |
| Telegram ke andar UPI app nahi khulta | Telegram ke in-app browser me UPI app-switch kabhi-kabhi nahi chalta. User "Open in browser" se kharide, claim link phir bhi Telegram me khulega. |
