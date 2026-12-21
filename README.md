# Abay Garment — E-commerce & Factory Management Platform

A full-stack MERN application for **Abay Garment**, a garment manufacturer and retailer in Ethiopia. It combines a customer storefront with role-based back-office tools for factory managers, store keepers, sellers, accountants, and administrators.

> Portfolio edition: the original academic project was audited, hardened, and cleaned up. See [Security model](#security-model) and [CHANGELOG.md](./CHANGELOG.md) for the P0 fixes.

---

## Highlights

- **Storefront** — browse products by store, search/filter, cart, addresses, checkout, Chapa payment, QR order receipt, reviews, and bulk quote requests.
- **Five staff roles** with dedicated dashboards and server-enforced permissions.
- **Factory inventory** — factory stock, per-store stock, stock requests, low-stock notifications, and delivery tracking.
- **Accountant workspace** — paid-order ledger, pending stock requests, revenue reports, and CSV export.
- **Secure auth** — httpOnly JWT cookie, server-verified Google Sign-In, hashed email OTPs with TTL, rate limiting, and role guards on every staff router.
- **Deploy-ready** — Vercel (client) + Render (server) with a `render.yaml` blueprint and SPA rewrites.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Client | React 18, Vite, Redux Toolkit, React Router, Tailwind CSS, Radix UI, Recharts, Axios |
| Server | Node.js, Express, MongoDB, Mongoose, JWT, bcrypt, Helmet, Morgan, express-rate-limit |
| Integrations | Chapa payments, Google Identity, Cloudinary image uploads, Nodemailer |
| Deployment | Vercel (static client), Render (API) |

---

## Roles

| Role | Dashboard | Main capabilities |
| --- | --- | --- |
| `buyer` | `/shop/home` | Shop, cart, addresses, checkout, order history, feedback, bulk requests |
| `seller` | `/seller/dashboard` | Assigned store products, orders, stock requests, reports |
| `store_keeper` | `/storekeeper/dashboard` | Stores, sellers, store inventory, product requests, delivery |
| `factman` | `/factman/dashboard` | Factory products, factory stock, orders, staff, reports, features |
| `accountant` | `/accountant/dashboard` | Paid transactions, pending requests, revenue reports, CSV export |
| `admin` | `/admin/dashboard` | Users, products, orders, feedback, features, reports, settings |

Server-side authorization is enforced with `requireAuth` / `requireRole` in
[`server/middleware/auth.js`](./server/middleware/auth.js) and per-route mounts in
[`server/server.js`](./server/server.js). Hiding a link in the UI is never the only control.

---

## Chapa Payment Flow

1. Checkout creates pending order(s) and reserves stock. The client sends the transaction
   reference to `POST /api/payment/initiate`, and the server creates a hosted Chapa checkout.
2. Chapa redirects the buyer to
   `https://your-store.example.com/shop/payment-success?tx_ref=...`. The page calls
   `POST /api/payment/verify`; the server verifies the transaction directly with Chapa and
   checks its status, amount, and currency before recording payment and clearing the cart.
3. Chapa also notifies the server through the webhook. Webhook events are independently
   verified against Chapa, and payment settlement is idempotent; a browser redirect alone
   never marks an order paid.

Configure this webhook URL in the Chapa dashboard, replacing the host with the public API
origin:

```text
https://your-api.example.com/api/payment/webhook
```

Set `API_PUBLIC_URL` to that API origin without a path or trailing slash. The server also
passes this webhook URL as Chapa's `callback_url` when starting a payment. Configure
`CHAPA_WEBHOOK_SECRET` to the webhook signing secret; if unset, signature validation falls
back to `CHAPA_SECRET_KEY`. The webhook endpoint accepts Chapa's signed JSON `POST` and
re-verifies payment details server-to-server.

---

## Project Structure

```text
abay-garment/
├── client/                 # React + Vite frontend
│   ├── src/
│   │   ├── components/     # role layouts, shared UI
│   │   ├── pages/          # route pages by role
│   │   └── store/          # Redux slices
│   ├── vercel.json         # SPA rewrites
│   └── .env.example
├── server/                 # Express API
│   ├── controllers/        # domain logic
│   ├── middleware/auth.js  # JWT + roles
│   ├── models/             # Mongoose schemas
│   └── routes/             # route modules
├── render.yaml             # Render blueprint
└── README.md
```

---

## Local Setup

### Prerequisites

- Node.js 22.12+
- MongoDB (Atlas or local MongoDB configured as a single-node replica set)
- Optional: Cloudinary, Chapa, Google OAuth, Brevo email API credentials

Stock reservation, release, and refund completion use MongoDB transactions. For local
development, start `mongod` with `--replSet rs0`, then initialize the replica set once with
`mongosh --eval 'rs.initiate()'`. The local connection string must include
`?replicaSet=rs0`; the example in `server/.env.example` is configured accordingly. Atlas
clusters support transactions without this local setup.

### 1. Server

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
# edit .env with your values
npm run dev                 # http://localhost:5000
```

Minimum required variables:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/abay-garment?replicaSet=rs0
JWT_SECRET=replace-with-a-long-random-string
CLIENT_URL=http://localhost:5173
```

The API refuses to start without `MONGODB_URI` and `JWT_SECRET`.

### 2. Client

```bash
cd client
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev                 # http://localhost:5173
```

```env
# No /api suffix. Leave empty to use the Vite proxy in development.
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=
```

### 3. Create the first admin

1. Register a normal account through the storefront and complete the OTP step.
2. In MongoDB Compass / `mongosh`, set that user's role:

```js
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

3. Log in again. The admin can create other staff accounts from **Admin → Users**, including accountants.

> In development, if `BREVO_API_KEY` / `EMAIL_FROM` are not set, the OTP is previewed in the server console instead of being emailed.

---

## Environment Variables

### Server

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | no | API port (Render provides it) |
| `NODE_VERSION` | Render only | Render runtime major version; blueprint sets `22` (local Node.js must be 22.12+) |
| `NODE_ENV` | no | `production` enables secure cookies and production URL checks; HTTP logs include the request ID in every environment |
| `MONGODB_URI` | **yes** | MongoDB connection string |
| `JWT_SECRET` | **yes** | Signs session JWTs |
| `JWT_EXPIRES_IN` | no | Token lifetime (default `7d`) |
| `CLIENT_URL` | **yes in production** | Frontend origin, used for CORS, Chapa return URL, reset links, and cookie policy |
| `CLIENT_URLS` | no | Comma-separated client origins; all values are URL-validated at production startup |
| `COOKIE_SAMESITE` | no | Explicit cookie policy: `none`, `lax`, or `strict`; overrides automatic site detection. `none` also enables `Secure` |
| `API_PUBLIC_URL` | **yes in production** | Public API origin, used for the Chapa callback URL and with the client URL to choose cookie policy |
| `GOOGLE_CLIENT_ID` | no | Server-side Google token audience |
| `CHAPA_SECRET_KEY` | no | Chapa payment API |
| `CHAPA_WEBHOOK_SECRET` | no | Chapa webhook signature secret; falls back to `CHAPA_SECRET_KEY` when unset |
| `CLOUDINARY_CLOUD_NAME` / `_API_KEY` / `_API_SECRET` | no | Image uploads |
| `BREVO_API_KEY` / `EMAIL_FROM` | production | OTP and reset emails over Brevo's HTTPS API (Render free blocks SMTP). `EMAIL_FROM` must be a Brevo-verified sender |
| `MAILJET_API_KEY` / `MAILJET_API_SECRET` | optional | Mailjet HTTPS API instead of Brevo (takes priority when set). `EMAIL_FROM` must be Mailjet-verified |
| `EMAIL_SERVICE` / `EMAIL_USER` / `EMAIL_PASS` | no | SMTP fallback, used only when no API provider is configured |

### Client

| Variable | Purpose |
| --- | --- |
| `VITE_API_URL` | Render API origin, **without** `/api` (e.g. `https://abay-api.onrender.com`) |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth client ID; must equal server `GOOGLE_CLIENT_ID` |

---

## Deployment

### Render (API)

1. Create a **Web Service** from the repository.
2. Root directory: `server`; build: `npm install`; start: `npm start`.
3. Health check path: `/healthz`.
4. Add the environment variables above. Set `NODE_ENV=production`, `CLIENT_URL=https://your-app.vercel.app`, `API_PUBLIC_URL=https://your-api.onrender.com`, a strong `JWT_SECRET`, `BREVO_API_KEY`, and a Brevo-verified `EMAIL_FROM`. Use a MongoDB Atlas connection string for `MONGODB_URI`, retaining `retryWrites=true&w=majority`; the stock and refund transactions require a replica set. Both public URLs are required for production startup and cookie policy. Brevo's HTTPS API works on Render's free plan, which blocks outbound SMTP.
5. Optional: use the included [`render.yaml`](./render.yaml) blueprint.

### Vercel (Client)

1. Import the repository; root directory `client`.
2. Framework preset: **Vite**. Build `npm run build`; output `dist`.
3. Add `VITE_API_URL=https://your-api.onrender.com` (no `/api`) and `VITE_GOOGLE_CLIENT_ID`.
4. `client/vercel.json` rewrites all routes to `index.html` for React Router.

### Session cookie deployment

For reliable sessions, use HTTPS and serve the client and API on the same site with custom
domains (for example, `shop.example.com` and `api.example.com`), or proxy `/api` through the
client's origin so browser requests stay same-site. By default, cross-site deployments use
`SameSite=None; Secure`; same-site deployments use `SameSite=Lax` (production cookies are
`Secure` and always `httpOnly`). Set `COOKIE_SAMESITE` to `none`, `lax`, or `strict` to
override the detected value; `none` always enables `Secure`. Cross-site cookies may be blocked
by browser privacy settings. Set `CLIENT_URL`/`CLIENT_URLS` and `API_PUBLIC_URL` to valid
public URLs. Production startup validates those URLs and logs the resolved policy once. All
state-changing `/api` requests also require the `X-Requested-With: XMLHttpRequest` header,
which the client sets globally.

### Post-deploy checks

- `GET https://your-api.onrender.com/api/health` returns `{ "success": true }`.
- Render health checks use `GET https://your-api.onrender.com/healthz`; it returns the same database-aware status as `/api/health`.
- Login sets an httpOnly `token` cookie (`SameSite=None; Secure` only for cross-site client/API deployments).
- Production startup validates client/API URLs and logs the resolved `SameSite` and `Secure` cookie policy once. An explicit `COOKIE_SAMESITE` value overrides automatic detection.
- Add the Vercel domain to the Google OAuth **Authorized JavaScript origins**.
- Set `CLIENT_URL` to the storefront origin and configure the Chapa webhook URL as
  `https://your-api.onrender.com/api/payment/webhook`.

---

## Security Model

The original project trusted the client for identity, prices, roles, and payment results. This edition fixes that:

- **Central auth middleware** verifies the JWT cookie and reloads the user on every request, so blocks and role changes apply immediately.
- **Server-derived ownership** — cart, address, order, feedback, and payment controllers use `req.user.id`, never a `userId` from the body.
- **Server-derived pricing** — order lines are rebuilt from `Product` / `StoreProduct` documents; client-supplied prices, titles, and totals are ignored.
- **Atomic stock reservation** — conditional `$inc` updates prevent overselling and roll back on partial failure.
- **Payment integrity** — Chapa amount is taken from the order, payment is confirmed only by server-side verification, and an order cannot be paid twice.
- **Role guards on every staff router** — admin, factman, seller, store keeper, and accountant namespaces are protected at mount time.
- **Google Sign-In** — the raw `credential` is verified server-side with `google-auth-library`; the client no longer decodes and trusts it.
- **OTP hardening** — pending registrations live in MongoDB, the OTP is hashed, expires after 10 minutes, and is limited to 5 attempts.
- **Operational hardening** — Helmet, CORS allowlist, 1 MB JSON limit, auth/payment rate limits, `/api` 404 handler, and centralized error handling.

### Known limitations

- No automated test suite yet; verification is manual + `node --check`, ESLint, and production builds.
- A cart that contains items from more than one store creates one order per store; the checkout screen starts online payment for the first order only. Split-store carts should be paid/confirmed separately.
- Bulk orders are a **quote/request** flow: the team confirms availability and pricing before payment. Approving a bulk request records a pending order for the buyer.
- The app does not include database migrations or seed data; create the first admin manually as described above.
- QR codes identify an order for staff lookup; marking an order as QR-verified is available through the API but not yet a dedicated staff screen.

---

## Scripts

```bash
# client
npm run dev      # Vite dev server
npm run build    # production build
npm run lint     # ESLint (0 errors)

# server
npm run dev      # nodemon
npm start        # production start
```

---

## License

MIT — see [LICENSE](./LICENSE).
