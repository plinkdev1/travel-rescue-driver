<div align="center">

# Travel Rescue — Driver App

### Ride-hailing-style delivery for rescue kits.

Drivers see available **delivery** and **return-pickup** legs, accept one, navigate with
Google Maps or Waze, broadcast live location, chat with the traveller, and earn per leg.

![Status](https://img.shields.io/badge/status-Phase%2011%20%E2%80%94%20live%20demo-5B52F0)
![Platform](https://img.shields.io/badge/platform-Expo%20%2B%20React%20Native-000020)
![Backend](https://img.shields.io/badge/backend-Convex%20(shared)-4F46E5)
![RBAC](https://img.shields.io/badge/RBAC-server--enforced-1E8A5F)

</div>

> **Satellite app.** A client of the **Convex backend owned by
> [`travel-rescue-customer`](https://github.com/plinkdev1/travel-rescue-customer)** (canonical).
> Every action is RBAC-guarded server-side (`delivery:fulfil`); status changes route through the
> shared reservation **state machine**. White-labelled from `tenants.theme`.

## What it does

Anyone with a vehicle (the ride-hailing model) can move kits:

- **Delivery leg** — collect a sealed kit and deliver it to the traveller → status goes *active*.
- **Pickup leg** — collect the used kit for return → status goes *return started*.

Each completed leg pays the **delivery / pickup fee** (configurable in Admin → Fees & payouts).
Live location broadcasts power the customer's real-time tracking. See the canonical repo's
[`docs/ECOSYSTEM-FLOWS.md`](https://github.com/plinkdev1/travel-rescue-customer/blob/main/docs/ECOSYSTEM-FLOWS.md).

## Screenshots

| Onboarding | Legs | Leg | Earnings | Settings |
|:---:|:---:|:---:|:---:|:---:|
| <img src="./docs/screenshots/01-onboarding.png" width="150" alt="Onboarding"> | <img src="./docs/screenshots/02-queue.png" width="150" alt="Available legs"> | <img src="./docs/screenshots/03-leg.png" width="150" alt="Leg (map · navigate · chat)"> | <img src="./docs/screenshots/04-earnings.png" width="150" alt="Earnings"> | <img src="./docs/screenshots/05-settings.png" width="150" alt="Settings (Maps/Waze)"> |

## Tech stack

Expo + Expo Router + React Native Web · Convex (`convex/react`, shared real-time backend) ·
Leaflet/OpenStreetMap (web map) · Zustand · TypeScript. Design tokens vendored from `@rebound/ui`.

## Getting started

> **Standing up dispatch (B2B)?** See [`docs/SETUP.md`](docs/SETUP.md) — point at your backend, provision
> drivers (RBAC + capabilities + vehicle), run the capability-gated leg queue → navigate → complete → payout
> loop, deploy. Rollout cadence: the **30/60/90 Launch Playbook** in the `travel-rescue-ecosystem` bundle.

```bash
# 1) Start the canonical backend (from the travel-rescue-customer repo):
#    CONVEX_AGENT_MODE=anonymous pnpm --filter @rebound/backend dev   # http://127.0.0.1:3210
#    pnpm --filter @rebound/backend seed
# 2) Run this app:
pnpm install
EXPO_PUBLIC_CONVEX_URL=http://127.0.0.1:3210 npx expo start --web
```

Demo-mode resolves the seeded `driver` user until Convex Auth lands; RBAC behind every action is real.

## License

Proprietary — © 2026. No third-party trademarks or third-party brand IP are used.

## 🎥 Walkthrough

A screen recording of the main flows is committed at
[`docs/videos/driver-walkthrough.webm`](docs/videos/driver-walkthrough.webm) (344K). GitHub shows a **View raw**
download for `.webm` files — click through to download and play. _(Optional: host it on YouTube/Loom and paste the
link in the table below for an inline player.)_

| Demo | What it shows | Hosted |
|---|---|---|
| **Driver (courier) app** | Queue → leg (**sealed-custody courier**: never-open notice + seal-intact gate) → earnings | _(add link)_ |

## 📄 Ownership & license

Proprietary software. Intellectual property is **retained by [Developer]**; **[Client]** holds a
**perpetual license** to run, modify, and deploy it (see [`LICENSE`](LICENSE)). Your deployment, data,
keys, and branding are yours. The builder's involvement ends at handover; ongoing support is a separate,
optional contract. Full statement: [`docs/OWNERSHIP.md`](docs/OWNERSHIP.md).

## Status & roadmap

**sealed-custody courier app — feature-complete PoC** (v0.8.1). Part of the Travel Rescue ecosystem — the full, canonical status register (what's shipped ecosystem-wide and the standards/hardening backlog) lives in **`travel-rescue-customer/ROADMAP.md`**.

- **Shipped here:** available delivery/pickup legs, accept, navigate (Maps/Waze), live location broadcast, per-leg earnings, chat.
- **Ahead (tracked centrally):** real auth, real payment capture, native mobile builds, and the trust/safety/compliance + testing/docs hardening backlog; plus vehicle/service-type generalisation and the earnings preview.
