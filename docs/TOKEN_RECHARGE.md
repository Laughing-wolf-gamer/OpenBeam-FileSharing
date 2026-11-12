# Token recharge and Workspace conversion

## Components and integration

- `TokenRechargeModal`: live balance, provider-priced package cards, smallest sufficient pack recommendation, shortfall, accessible focus handling, separate-window checkout, pending/error/success states, transaction reference, manual verification. Insufficient-upload events keep their existing contract.
- `PricingModalOverlayProvider`: existing shortfall API plus explicit `tokens:recharge` events. Unverified zero-balance users still receive email verification guidance.
- `TokenConversionPrompts`: one lightweight status request on account/balance changes, low-balance and post-upload prompts, 24-hour dismiss behavior. It does not poll.
- `WorkspaceUpgradeBanner`: links to existing plans, no unsupported benefit or savings claims, seven-day snooze. Frequent-use eligibility comes from stored upload count.
- `CheckoutConfirmation`: replaces unconditional pricing-page success. Only a backend-verified receipt permits success; pending payments remain retryable. Returns to an existing opener when possible.
- Header and dashboard balance actions open recharge without navigating away from selected files.

## Backend

- `GET /api/pricing/recharge-options` (authenticated): visible, one-time, positive-token packages. Prices come from the configured provider, cached for 60 seconds; balances are never shared/cached. Variable-price and unavailable products are excluded.
- `GET /api/pricing/recharge-status` (authenticated): balance, low threshold, real upload-frequency eligibility; no gateway call.
- Existing create-checkout API remains; optional `X-Checkout-Intent` prevents repeated order creation using Redis. CORS allows the new header. Requests without it retain their existing contract.
- Existing sync-checkout API adds `applied`, optional `receipt`, and terminal-state restart information. Receipt lookup stays scoped to the signed-in account. Dodo verification uses stored gateway references rather than trusting a payment ID alongside an order ID.
- Token credits atomically add a payment reference and increment balance in the same user update. Existing legacy Stripe applied markers and Dodo applied orders remain honored. New credits can safely retry after a failed order update. Upload token cost/charging code is unchanged.
- Receipt amounts are shown only when a verified provider total is available. Configured base prices are not substituted for paid amounts.

## Configuration

No new required variables or dependencies. Existing payment provider credentials, product mappings, client origin, Redis, MongoDB, and GA4 configuration remain required.

Optional backend variables:

- `LOW_TOKEN_THRESHOLD` (default `10`): balance at which the dismissible prompt appears; set according to your configured upload cost and product policy.
- `WORKSPACE_RECOMMEND_UPLOADS` (default `10`): recorded upload count for frequent-user recommendations.

## Files created

- `backend/controllers/recharge.controller.js`
- `backend/lib/paymentTokenGrant.js`
- `backend/lib/recharge.js`
- `backend/lib/recharge.test.js`
- `backend/middleware/checkoutIntent.middleware.js`
- `frontend/src/components/overlays/TokenRechargeModal.js`
- `frontend/src/components/overlays/TokenRechargeModal.test.js`
- `frontend/src/components/layouts/CheckoutConfirmation.js`
- `frontend/src/components/layouts/TokenConversionPrompts.js`
- `frontend/src/components/layouts/WorkspaceUpgradeBanner.js`
- `frontend/src/utils/recharge.js`
- `frontend/src/utils/recharge.test.js`
- `frontend/src/utils/rechargeAnalytics.test.js`
- `docs/TOKEN_RECHARGE.md`

## Files modified

- `backend/controllers/payment-controller/dodo.controller.js`
- `backend/controllers/payment-controller/stripe.controller.js`
- `backend/middleware/index.js`
- `backend/models/user.model.js`
- `backend/routes/pricing.route.js`
- `frontend/src/components/layouts/Header.js`
- `frontend/src/components/overlays/PricingModalOverlay.js`
- `frontend/src/components/overlays/PricingModalOverlay.test.js`
- `frontend/src/pages/DashboardPage.js`
- `frontend/src/pages/PricingPage.js`
- `frontend/src/utils/analytics.js`

## Verification

Automated checks:

```powershell
node --test backend/lib/recharge.test.js backend/lib/adminActivity.test.js
cd frontend
node node_modules/react-scripts/bin/react-scripts.js test --watch=false --runInBand --runTestsByPath src/components/overlays/PricingModalOverlay.test.js src/components/overlays/TokenRechargeModal.test.js src/utils/recharge.test.js src/utils/rechargeAnalytics.test.js src/components/auth/EmailVerificationNotice.test.js
npm run build
```

Before production rollout, use provider sandbox credentials and a test database:

1. Verify displayed package prices against mapped provider products, including zero-decimal currencies, discounts, tax-inclusive/exclusive products, and any regional pricing.
2. Select files and nested folders; trigger backend insufficient-token responses. Confirm the recommendation covers the shortfall or the limitation is explained.
3. Block pop-ups: no order should be created. Allow pop-ups: original files must remain selected. Complete, cancel, expire, and fail a test payment. Check pending verification and expired auth.
4. Race a webhook with manual verification, then retry both. Confirm one token credit and one purchase conversion. Simulate user-update and order-update failures, then retry fulfillment.
5. Refresh/close the checkout window and reopen the recharge modal. Confirm pending references can be checked again. Refreshing/closing the original upload tab cannot preserve browser File objects; the UI states this before checkout.
6. Decline analytics consent and verify no GA4 recharge events. With consent, verify one standard purchase per confirmed transaction with a known paid total, and no emails/filenames/raw URLs in the payload.
7. Test keyboard Tab/Shift+Tab/Escape, small screens, empty catalog, unavailable gateway, Redis failure, and seven-day/24-hour snoozes.

## Deployment limits and remaining live checks

- No real payment or production database was used during implementation. Provider redirects, taxes, webhooks, regional adjustments, and visual behavior require the sandbox checks above.
- Final payable amounts that depend on gateway checkout details are confirmed at the gateway, not guessed in the modal. A provider total absent from a Dodo response is omitted from receipt/GA purchase value; the verified token conversion still records.
- File selections survive while the original upload component/tab remains mounted. A full-page reload cannot restore browser File objects. Popup communication can be severed by provider/browser opener policies; manual **Check payment status** remains available.
- Deploy updated payment handlers together; do not run old fulfillment workers concurrently with the new atomic-reference mechanism. Preserve existing applied markers and orders. User payment-reference arrays grow with successful purchases and should be monitored for very high-volume accounts.
- Shortfall recommendations use backend upload-attempt costs; no client token-spending formula was introduced. Retrying upload is explicit after confirmation, so payment does not automatically trigger a second upload.
- Package provider-price cache can lag product edits by 60 seconds. Checkout is always server/provider-authoritative; final adjustments are disclosed before payment at checkout.
