# Huez Living — complete store

A premium home-décor store (storefront + Shopify-style admin) built with Next.js, MongoDB Atlas, Cashfree, Shiprocket, ImageKit and BigRock cPanel SMTP, ready to deploy on Vercel.

---

## 1. What's included

**Storefront:** home, collections, product pages (gallery zoom, variants, pincode delivery check), search, cart, checkout (Cashfree online + cash on delivery, coupons), order confirmation, order tracking, journal, 50 city pages, contact, About and policy pages, 404.
Every page has exactly one `<h1>`, its own meta tags, structured data and 12 unique FAQs (6 left / 6 right).

**Admin (`/admin`):** dashboard, orders (status flow, book Shiprocket courier, Cashfree refunds), products, collections, reviews, customers, leads, discounts, journal, city pages, FAQs, pages, settings, staff roles and activity log.

**Automation:**
- Payment is confirmed by Cashfree's API, not just the browser redirect. The webhook is signature-checked.
- Abandoned online payments release their stock after 45 minutes (Vercel cron).
- Shiprocket tracking updates order status automatically.
- Emails go out for order placed, shipped, delivered, cancelled and refunded, plus a new-order alert to you.

**SEO / AEO / GEO:**
- `sitemap.xml` (with images), `robots.txt` and `llms.txt` (a summary of the store for AI assistants).
- Google Merchant feed at `/feeds/google-merchant.xml`.
- Structured data:
  - store-wide: Organization, WebSite and SearchAction;
  - products: Product schema with shipping details and return policy;
  - pages: Breadcrumbs, FAQ, Article, CollectionPage and ItemList.
- Canonical URLs on every page, and filtered/sorted views are noindexed.

**Security:** see section 6.

---

## 2. Accounts you need (all have free or low-cost starts)

| Service | What for | Where |
|---|---|---|
| **Vercel (Pro)** | Hosting. Hobby is non-commercial and limits cron jobs | vercel.com |
| **MongoDB Atlas** | Database | mongodb.com/atlas |
| **Cashfree Payments** | Online payments. Submit KYC; sandbox works immediately | merchant.cashfree.com |
| **Shiprocket** | Couriers, AWB, tracking | app.shiprocket.in |
| **ImageKit** | Product images | imagekit.io |
| **BigRock cPanel email** | Store and order emails over authenticated SMTP | bigrock.in |
| **Upstash Redis** | Shared rate limiting (free tier) | upstash.com |

---

## 3. Run it on your computer

```bash
npm install
cp .env.example .env.local        # fill in the values (see section 4)
cp .env.local .env                # the seed scripts read .env
npm run seed                      # owner login, collections, settings, 50 cities
npm run seed:content              # 12 FAQs per page, publishes all 50 city guides, 12 journal articles, policy pages
npm run dev                       # store → http://localhost:3000   admin → /admin
```

Preview without a database: `STORE_DEMO=1 npm run dev`. This uses sample products and is ignored on Vercel.

Checks: `npm test` (pricing and security unit tests), `npm run typecheck`, `npm run build`, `npm run seed:content -- --check`.

---

## 4. Deploy to Vercel (step by step)

1. **MongoDB Atlas:**
   - Create a cluster (M10+ recommended for production).
   - Create a database user.
   - Network Access → allow Vercel. Use Atlas's Vercel integration, or `0.0.0.0/0` together with a strong password.
   - Copy the connection string, using a database name like `huez_prod`.
2. **Push the code to GitHub**, then in Vercel: *Add New → Project → Import*.
3. **Environment variables** (Vercel → Settings → Environment Variables). Copy every key from `.env.example` and set:
   - `NEXT_PUBLIC_SITE_URL=https://www.yourdomain.com`
   - `AUTH_SECRET`, `CRON_SECRET`, `SHIPROCKET_WEBHOOK_TOKEN`: long random strings. Generate one with:
     `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
   - `CASHFREE_ENV=sandbox` for testing, `production` after KYC approval.
4. **Deploy.** The region is set to Mumbai (`bom1`) in `vercel.json` for fast pages in India.
5. **Seed production once.** From your computer, with `.env` pointing at the production database, run:
   `npm run seed && npm run seed:content`
   Sign in at `/admin` and **change the owner password** (Staff → Reset password, or create a new Super Admin).
6. **Domain:** Vercel → Domains → add `yourdomain.com` and `www`. HTTPS is automatic.
7. **Cashfree:**
   - Dashboard → Developers → Webhooks → add `https://www.yourdomain.com/api/webhooks/cashfree` (payment events).
   - Add your domain to the whitelisted domains.
8. **Shiprocket:**
   - Settings → API → create an API user and put its email and password in the env vars.
   - Settings → API → Webhooks → URL `https://www.yourdomain.com/api/webhooks/tracking`, token = `SHIPROCKET_WEBHOOK_TOKEN`.
   - Set `SHIPROCKET_PICKUP_LOCATION` (the pickup address name) and `SHIPROCKET_PICKUP_PINCODE`.
9. **BigRock email:** create an order mailbox in cPanel → Email Accounts. In cPanel → Email Accounts → Connect Devices, copy the secure SMTP server details. Set `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, and `SMTP_PASSWORD`; BigRock's cPanel default is usually `mail.yourdomain.com`, port `465`, SSL. Set `EMAIL_FROM` to that mailbox (optionally with a display name), `EMAIL_REPLY_TO`, and `ADMIN_ALERT_EMAIL`. Make sure SPF, DKIM, and DMARC records are valid in the DNS provider currently authoritative for your domain. Check your hosting plan's outbound mail limits and test delivery to Gmail and Outlook.
10. **Google:**
    - Search Console → add the domain and submit `https://www.yourdomain.com/sitemap.xml`.
    - Merchant Center → Feeds → scheduled fetch of `/feeds/google-merchant.xml`.

### Before you take real orders
- [ ] Admin → Settings: store details, GSTIN, shipping, COD, returns, social links, logo.
- [ ] Admin → Pages: fill the **[brackets]** in Privacy Policy and Terms (legal name, address, Grievance Officer), then publish. Cashfree requires these pages.
- [ ] Add products with photos and alt text; mark a few *Featured*.
- [ ] Optional: Admin → City pages → add verified delivery days for a city to show them on its page (otherwise shoppers check their pincode for a live estimate).
- [ ] Admin → Journal: add a cover image to each of the 12 articles.
- [ ] Place a sandbox test order (online and COD), book a courier, and test a refund.
- [ ] Switch `CASHFREE_ENV=production` with live keys and redeploy.

---

## 5. Day-to-day in the admin

- **Orders:**
  - COD orders arrive as *Pending*. Confirm them (call the customer if unsure), then **Book courier**.
  - Prepaid orders arrive *Confirmed* once paid.
  - Shipping, out-for-delivery and delivered updates come in automatically from Shiprocket.
- **Refunds:** open a paid online order → *Refund…* → amount and reason. The money goes back via Cashfree.
- **Content:**
  - Edit any page's FAQs in *FAQs*.
  - Products without custom FAQs automatically get 12 built from their own details and your settings.
- **Activity log:** sign-ins, failed sign-in attempts and every change.

---

## 6. Security

- **Headers:** strict Content-Security-Policy, HSTS, X-Frame-Options DENY, nosniff, Permissions-Policy.
- **CSRF:** every state-changing request must come from your site. Webhooks are verified by signature (Cashfree HMAC-SHA256 with replay window) or by token (Shiprocket); cron jobs require `CRON_SECRET`.
- **Payments:**
  - Totals are always recomputed on the server.
  - Stock and coupon use are reserved atomically, so there's no overselling or over-use of limited codes.
  - Payment is confirmed only by asking Cashfree's API, and the amount must match.
  - No card or UPI data ever touches your server.
- **Admin:**
  - bcrypt passwords and an HttpOnly `__Host-` cookie.
  - Rate limits: 10 sign-in tries per 15 minutes per IP and 20 per hour per account; the account locks for 15 minutes after 5 failures.
  - Sessions are revoked instantly on role or password changes.
  - Full audit log.
- **Input:** JSON-only bodies of at most 512 KB, with NoSQL-operator and prototype-pollution keys rejected, plus strict validation. HTML is sanitised on save and on render, and order links need a secret key.
- **Rate limits** on checkout, lead forms, pincode checks and tracking. Set Upstash so limits apply across all Vercel servers.
- **Dependencies:** Next.js 15.5.31, Mongoose 9.13, Zod 4.6. `npm audit` showed 0 vulnerabilities at handover; re-run it monthly.
- **Your part:** two-factor login on Vercel, Atlas, Cashfree, Shiprocket, ImageKit and BigRock; restrict ImageKit uploads to images; keep `.env` files out of git.
