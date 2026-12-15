@AGENTS.md

# Shadab — Claude Code Guide

## What this is
Full-stack restaurant ordering website for Shadab, an authentic Hyderabadi cuisine restaurant in Chicago, IL. Built with **Expo SDK 56 + React Native Web** — **web is the launch target** (Firebase Hosting). iOS/Android are not in scope for launch; the codebase still uses Expo/RN primitives that compile to the browser.

Forked from the Deccan Bawarchi codebase and re-themed; feature set is the same (menu, cart, checkout, self-delivery, buffet, reservations, catering, loyalty, order tracking, admin dashboard).

## Tech Stack
- **Expo SDK 56** + **Expo Router** (file-based routing, `app/` directory)
- **Firebase**: Auth, Firestore, Storage, Cloud Functions, Hosting (project `shadab-5c64e`)
- **Zustand** for cart/auth/order/notification state
- **TanStack Query** for server state & caching
- **Clover** Hosted Checkout for payments (server-only, via `server/` + Cloud Functions webhook) — no Stripe, no DoorDash
- **Self-delivery** — in-house drivers, distance-based fee (free ≤1mi, $1/mi after), free US Census geocoding
- **NativeWind** (Tailwind) + custom theme (`constants/theme.ts`)
- **Design**: Nizami Emerald — `#0d2b22` bg, `#1e5a45` surface, `#c9a24b` gold accent, `#f3ead9` ivory text

## Key Invariants
- All money stored as **integers in cents** in Firestore; displayed as formatted dollars in UI
- Loyalty points awarded **server-side only** in Cloud Function when an order reaches its terminal status: `'delivered'` for delivery orders, `'picked_up'` for pickup orders (pickup has no separate delivery event)
- All Firestore writes involving money use **transactions**
- Clover credentials **never** in client code — `server/` and Cloud Functions only
- Delivery fee is **recomputed server-side** at order creation (never trusted from the client); delivery-only $20 minimum order. Hours are 2:00 PM–midnight until **24-hour service starts Wed Oct 21** (`OPEN_24_HOURS_START_DATE`; `constants/config.ts` picks the hours at page load)
- Buffet meals, prices, grand opening week (Fri Oct 16 – Thu Oct 22, 2026), reservation pricing, and cancellation policy live in `constants/buffetSchedule.ts` — an identical copy is in `server/src/lib/buffetSchedule.ts`; edit both
- Buffet in **America/Chicago**: **breakfast Mon–Thu** 7:00 AM–1:00 PM ($13.99, online reservations until 10 AM), **brunch Fri, Sat & Sun** 10:00 AM–3:00 PM ($19.99, bookable until 2:30 PM), dinner every day 6:30 PM–12:00 AM ($24.99, $19.99 opening week); `days` on the meal sets which days it runs. **No lunch buffet** (`discontinued` — hidden and not bookable; the key stays so older reservations still read). Opening day (Fri Oct 16) started with dinner. Menus for each listed meal are edited in Admin → Buffet
- Home page promo video: `components/home/BuffetPromoVideo.tsx`, files in `public/assets/video/` — use a new filename when replacing it (browsers cache the old one)
- Reservations charge a **20% deposit of the buffet price, before tax** online (`RESERVATION_DEPOSIT_PERCENT`, Clover Hosted Checkout); the balance (rest of the buffet + 10.75% Chicago tax) is paid at the restaurant (`balanceDueCents`). Kids 4–10 half, under 4 free; max 100 guests per 90-minute block (`RESERVATION_BLOCK_CAPACITY`); online bookings need 2 hours' notice (`RESERVATION_MIN_NOTICE_MINUTES`), same-day OK. Online seatings stop at each meal's `reservationsUntil` — breakfast 10 AM, dinner 9 PM (brunch has none); after that the buffet is walk-in, first come, first served (`getWalkInNote`, shown by `components/shared/WalkInNotice.tsx`). Cancellation: deposit refunded 48h+ before seating, else the whole deposit is kept — cancelled by phone, staff cancel in admin and refund in Clover. Only Clover's signed webhook marks a reservation paid
- Tax rate 10.75% is duplicated in `buffetSchedule.ts`, `lib/services/cartService.ts`, `server/src/lib/cartTotals.ts`
- Auth prompt appears only at checkout, never blocks browsing or cart
- Single active location: `chicago-il` — 2311 W Devon Ave, Chicago, IL 60659 · (877) 742-3222 · https://shadab.io (see `constants/config.ts`)

## Important Files
- `constants/theme.ts` — all colors, spacing, fonts, border radius
- `constants/buffet.ts` — re-exports `buffetSchedule.ts` plus buffet highlights, mutton specialties
- `constants/config.ts` — business hours, loyalty config, default location
- `constants/staticLocations.ts` — the Chicago location record
- `lib/firebase.ts` — Firebase init (Auth, Firestore, Storage)
- `hooks/useBuffet.ts` — live Firestore listener + Chicago timezone logic
- `server/src/lib/cloverLocations.ts` — Clover per-location credential resolution
- `store/cartStore.ts` — cart (items, promo, loyalty, gift card, tip)
- `store/authStore.ts` — Firebase user + profile + admin flag
- `firestore.rules` — security rules (admin email allowlist lives here — keep in sync with `lib/adminAuth.ts` and `functions/src/admin/isAdmin.ts`)

## Entry Point
`main` in `package.json` is `expo-router/entry`. Screens live in `app/`.

## Running Locally
```bash
npm run web
npm run build

cd functions && npm install && npm run serve
cd server && npm install && npm run dev
```

## Deploy Web
Run these as **separate commands** (do not paste inline `#` comments on the same line):

```bash
npm run build
firebase deploy --only hosting
```

## Seeding Firestore
```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/serviceAccount.json
npm run seed
```

## Still TODO before launch
- Real admin email(s) — replace the `admin@shadab.com` placeholder in `firestore.rules`, `lib/adminAuth.ts`, `functions/src/admin/isAdmin.ts`
- Clover merchant credentials (`CLOVER_LOCATIONS_JSON` or per-location env vars — see `.env.clover.local.example` / `server/.env.example`)
- Firebase config values in `.env` (copy from `.env.example`)
- Real menu items/prices/photos — currently carried over from Deccan Bawarchi as placeholders (`constants/staticMenu.ts`, `assets/`)
- Brand assets — transparent logo, icon, splash image (still Deccan Bawarchi's placeholders in `assets/`); flyer artwork crops are in `assets/flyers/`
