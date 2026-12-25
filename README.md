# Jai Unisex Salon

Full-stack Progressive Web App (PWA) and salon operations platform for **Jai Unisex Salon** (`7:00 AM – 9:00 PM` IST daily) — featuring instant slot booking, a haircut & beard styles lookbook, beauty products shop with VIP membership, live AI crowd wait-time tracking, digital/thermal invoicing, and an owner POS & analytics dashboard.

## App Preview

### Customer Mobile PWA

| Welcome Screen | Quick Onboarding | Home Screen |
| :---: | :---: | :---: |
| ![Jai Unisex Salon Welcome Screen](./docs/screenshots/welcome-screen.jpg) | ![Jai Unisex Salon Onboarding Modal](./docs/screenshots/onboarding-modal.png) | ![Jai Unisex Salon Home Screen](./docs/screenshots/home-screen.png) |

| Style Lookbook | Slot Booking (`7 AM – 9 PM IST`) |
| :---: | :---: |
| ![Jai Unisex Salon Style Lookbook](./docs/screenshots/styles-lookbook.png) | ![Jai Unisex Salon Slot Booking](./docs/screenshots/booking-screen.png) |

### Admin Dashboard & Analytics

![Jai Unisex Salon Admin Dashboard](./docs/screenshots/admin-dashboard.png)

## Key Features

- **Customer Booking & Persistent Onboarding (`/`, `/welcome`, `/book/[id]`):** Two-step full-screen welcome gate (`90-day` HttpOnly customer session cookie), dynamic `07:00 AM – 09:00 PM` IST 30-minute slot picker with `Morning 7–12`, `Afternoon 12–5`, and `Evening 5–9` filters, add-ons, and 1-tap WhatsApp confirmation/cancellation links.
- **Haircut & Beard Lookbook (`/styles`):** Filterable style cards by category and face shape with full-screen `"Show to Barber"` reference sheets.
- **Beauty Products Shop & VIP Club (`/shop`, `/profile`):** Product catalog, coupon/birthday/referral discounts, cart checkout, order tracking, and VIP pass support.
- **Live AI Crowd Counter (`/camera`, `/api/crowd/stream`):** Browser webcam occupancy detection via `@tensorflow/tfjs` + `@tensorflow-models/coco-ssd` streaming real-time wait estimates over Server-Sent Events (SSE).
- **Admin Dashboard & 2-Tap Walk-In POS (`/admin`):** Role-protected owner portal featuring unified Online + Offline revenue charts, 2-tap Cash/UPI POS billing, cash-box reconciliation, No-Show tracking, catalog management, and customizable salon branding.

## Tech Stack

- **Framework:** Next.js 16 (App Router, React 19, TypeScript)
- **Styling & Motion:** Tailwind CSS v4, Lenis smooth scrolling, Animate UI (`@animate-ui/react` + `motion`)
- **Database & ORM:** Prisma (`SQLite` for local development, `PostgreSQL` via Docker Compose)
- **Auth & Security:** `jose` JWT HttpOnly cookies, `bcryptjs`, `zod`, HMAC-SHA256 signed booking action tokens

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```

3. **Push Prisma schema & seed sample data:**
   ```bash
   npx prisma db push
   npx prisma db seed
   ```

4. **Start the development server:**
   ```bash
   npm run dev
   ```

Open [http://localhost:3000](http://localhost:3000) in your browser.
