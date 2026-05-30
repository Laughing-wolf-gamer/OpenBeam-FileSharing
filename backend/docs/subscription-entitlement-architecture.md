# Subscription Entitlement Architecture

## Goal
Centralize premium access into a single entitlement system so feature unlocks are consistent across:
- Workspace creation
- Replace file without changing links
- Advanced file lifecycle controls

## Core Design

### 1) Plan-level entitlement source
`Payment` plan documents now support:
- `entitlements: string[]`

If a premium plan has no explicit entitlements, the system falls back to default premium entitlements.

### 2) Canonical feature keys
Backend and frontend use the same feature keys:
- `workspace.create`
- `file.replace.keep-link`
- `file.lifecycle.advanced`

### 3) Entitlement resolver
`backend/lib/subscriptionEntitlements.js` resolves a user snapshot:
- Determines tier (`free`, `premium`, `admin`)
- Resolves plan by `user.priceId` when subscribed
- Produces `features` map and `featureList`

Admin and superadmin always get all features.

### 4) Reusable enforcement middleware
`backend/middleware/entitlement.middleware.js`:
- `requireEntitlement(featureKey)`
- Loads current user
- Builds entitlement snapshot
- Returns `403 PREMIUM_FEATURE_REQUIRED` if denied

### 5) Route-level protection
- `POST /api/workspaces` requires `workspace.create`
- `POST /api/upload/replace-merge` requires `file.replace.keep-link`
- `PUT /api/upload/replace-file/:id` requires `file.replace.keep-link`

### 6) Controller-level protection
Controller checks use entitlement helpers for defense-in-depth:
- `replaceFileWithoutChangingLink`
- `mergeReplaceChunks`
- `updateFileLifecycle` premium fields require `file.lifecycle.advanced`

### 7) Auth payload propagation
Auth responses include `user.entitlements` so frontend can gate UI from server truth.

## Frontend Consumption
`frontend/src/utils/subscriptionEntitlements.js` exposes:
- `SUBSCRIPTION_FEATURES`
- `hasSubscriptionFeature(user, featureKey)`

Supports backward compatibility: if `user.entitlements` is missing, falls back to `hasActiveSubscription` and admin role.

## Upgrade Path
To add new premium features:
1. Add a new key to backend and frontend constants.
2. Optionally add key to default premium set.
3. Enforce via `requireEntitlement()` in route or controller.
4. Gate frontend UI with `hasSubscriptionFeature()`.
5. Add key to relevant plan's `entitlements` in admin pricing flows.

## Response Contract (user object)
`user.entitlements`:
- `tier`: `free | premium | admin`
- `hasActiveSubscription`: boolean
- `plan`: `{ name, priceId } | null`
- `features`: record of feature key -> boolean
- `featureList`: string[]
