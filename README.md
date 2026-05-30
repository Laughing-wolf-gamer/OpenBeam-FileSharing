# OpenBeam File Sharing

## Pricing, Subscriptions, and Token Packs (Stripe)

This repo supports:
- **Subscriptions** (Stripe Checkout `mode=subscription`) → sets `user.hasActiveSubscription=true`
- **Token packs** (Stripe Checkout `mode=payment`) → credits `user.tokenBalance += tokenAmount`

### 1) Configure env vars

- Backend: copy [backend/.env.example](backend/.env.example) → `backend/.env` and fill values
- Frontend: copy [frontend/.env.example](frontend/.env.example) → `frontend/.env` and fill values

Required for Stripe flow:
- `CLIENT_URL` (backend) must match your frontend origin (e.g. `http://localhost:1021`)
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (backend)

### 2) Create Stripe Prices

Create Stripe Products/Prices in your Stripe dashboard:
- Recurring prices for subscription plans
- One-time prices for token packs

Store each Stripe `priceId` inside the `Payment` collection in MongoDB.

### 3) Add pricing plans to MongoDB

The frontend Pricing page reads plans from `GET /api/pricing/plans`.
You can create plans via the admin pricing endpoints (see backend admin routes), or seed the `Payment` collection.

Token packs must have:
- `priceType: "one-time"`
- `tokenAmount: <number>`

### 4) Run Stripe webhooks (local dev)

Use the Stripe CLI to forward webhooks to the backend:
- Run: `stripe listen --forward-to http://localhost:5000/api/webhooks/stripe`
- Copy the printed `whsec_...` into `STRIPE_WEBHOOK_SECRET`

The webhook credits tokens / activates subscriptions and keeps `hasActiveSubscription` updated on subscription changes.

### 5) Test the full purchase flow

- Start backend: `cd backend` → `npm run dev`
- Start frontend: `cd frontend` → `npm start`
- Visit `/pricing`
- Click **Subscribe** or **Buy Tokens**

On return from Stripe, the app:
- syncs the Checkout Session (so the UI updates immediately), and
- also relies on the Stripe webhook for guaranteed fulfillment.
