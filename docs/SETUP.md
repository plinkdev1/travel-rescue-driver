# 🏗️ B2B Setup — the Driver (courier) app

The Driver app is your **on-demand dispatch** surface: drivers see available **delivery** and return
**pickup** legs, accept one, navigate (Maps/Waze), broadcast live location, and earn per leg. The model is a
generic, capability-gated **dispatch engine** (ready to extend to rideshare/parcel/luggage/food). It's a
**satellite** of `travel-rescue-customer` (which owns the backend) — stand the backend up there first.

> Full standup order: `travel-rescue-customer/docs/SETUP.md`. Rollout cadence: the **30/60/90 Launch
> Playbook** in the `travel-rescue-ecosystem` bundle.

## 0. Prerequisites
- **Node ≥ 20** + **pnpm**.
- Your **backend URL** (local `http://127.0.0.1:3210` for eval, or your production Convex deployment).
- For live navigation, a **Google Maps** key — entered in **Admin → Integrations** (not here).

## 1. Point it at your backend
```bash
cp .env.example .env
# EXPO_PUBLIC_CONVEX_URL=http://127.0.0.1:3210   (or your production deployment)
```

## 2. Run
```bash
pnpm install
EXPO_PUBLIC_CONVEX_URL=http://127.0.0.1:3210 npx expo start --web --port 8084
# or: npx expo start  → scan the QR with Expo Go
```

## 3. Provision drivers (in Admin)
In **Admin → Users**, create the account with the **`driver`** RBAC role, **capabilities** (`delivery` and/or
`pickup`) and a `vehicle`. The leg queue is **capability-gated** — a driver only sees legs they can take.
Per-leg fees are set in **Admin → Fees & payouts**.

## 4. What they do here
Available legs (delivery / return pickup) → **accept** → navigate (Maps/Waze deep-link) → **broadcast live
location** → **complete** → the reservation advances and the **per-leg payout** is recorded. Earnings read the
payout ledger.

## 5. Deploy
- **Web:** `npx expo export -p web` → host `dist/` on any CDN.
- **Mobile:** EAS build → app stores (set `EXPO_PUBLIC_CONVEX_URL` in the build profile).

## Guardrails
Provisioned accounts + least-privilege RBAC · keys in Admin → Integrations (never in code) · the platform
never custodies funds · privacy by design (live location is sensitive personal data).
