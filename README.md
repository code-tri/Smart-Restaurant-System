[smart_qr_bistro_readme.md](https://github.com/user-attachments/files/36617224/smart_qr_bistro_readme.md)
# Smart QR Bistro

An end-to-end **QR table-service restaurant web app**. Guests scan a table QR code, browse the menu, order, track live status, pay, and earn rewards right from their phone—while staff manage live orders, multi-station kitchens, floor maps, and analytics in real time.

* **Live Deployment:** <https://smart-restaurant-system-p8cu.vercel.app>

* **Repository:** <https://github.com/code-tri/Smart-Restaurant-System>

* **Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, shadcn/ui, Sanity CMS, Zod, Zustand

## Quick Links

### Public & Staff Routes

| Route | Description | Role | 
| ----- | ----- | ----- | 
| `/` | Home / landing page | Public | 
| `/staff/login` | Role-based PIN login | Staff | 
| `/staff/orders` | Live order approval board | Waiter / Admin | 
| `/staff/floor` | Floor map, table status & waiter calls | Waiter / Admin | 
| `/kitchen` | Kitchen station picker | Kitchen / Admin | 
| `/kitchen/grill` | Grill station live ticket board | Kitchen / Admin | 
| `/kitchen/wok-hot` | Wok & Hot station live ticket board | Kitchen / Admin | 
| `/kitchen/cold-bar` | Cold & Bar station live ticket board | Kitchen / Admin | 
| `/admin/qr-codes` | Printable table QR codes | Admin | 
| `/admin/analytics` | Sales & restaurant analytics | Admin | 
| `/studio` | Sanity Studio CMS | Admin | 

### Guest Routes (Private Table Token)

Every guest opens a private, unguessable table link from the QR code (validated server-side with `getTableByToken()`):

| Route | Description | 
| ----- | ----- | 
| `/t/[token]` | Table welcome screen | 
| `/t/[token]/menu` | Menu with category & allergen filters and dish details | 
| `/t/[token]/cart` | Cart with size, spice level, notes & quantity | 
| `/t/[token]/orders` | Table order history | 
| `/t/[token]/order/[id]` | Live order status & waiting panel | 
| `/t/[token]/bill` | Bill, tip, split view, bank-transfer payment & receipt | 
| `/t/[token]/play` | Spice quiz (engagement while waiting) | 
| `/t/[token]/rewards` | Loyalty points & rewards | 

## Key Features

### Guest Flow

* **Private QR Sessions:** Unguessable table tokens checked on every guest route.

* **Smart Ordering:** Browse by category/allergen, customize size/spice/notes, and submit orders with **server-recomputed pricing**.

* **Live Tracking & Service:** Real-time order status updates, waiting panel, and a one-tap **Call Waiter** button.

* **Checkout & Engagement:** Bill splitting, tipping, bank-transfer payment handshake, printable receipt, post-meal 5-star review, spice quiz, and loyalty rewards.

### Staff & Kitchen Flow

* **Role-Based PIN Access:**

  * **Waiter:** Orders & Floor map only (blocked from `/kitchen`).

  * **Kitchen:** Assigned kitchen stations only.

  * **Admin:** Full staff access plus QR codes, analytics, and Sanity Studio.

* **Controlled Order Lifecycle:** `pending` → `approved` → `preparing` → `ready` → `served` → `paid`.

* **Station-Safe Multi-Station KDS:** Each kitchen station (`Grill`, `Wok & Hot`, `Cold & Bar`) can mark its own ticket served without prematurely closing the entire multi-station order until all stations are listed in `servedStationIds`.

## Local Setup

1. **Install dependencies**

   ```
   npm install
   
   ```

2. **Configure environment variables**
   Copy `.env.example` to `.env.local` and add your Sanity project credentials, tokens, and app URL.

3. **Add CORS origins in Sanity**
   In [sanity.io/manage](https://www.sanity.io/manage) → **API** → **CORS origins**, add your local origin (e.g., `http://localhost:3014`) and production Vercel URL with **Allow credentials** enabled.

4. **Run locally**

   ```
   npm run dev
   
   ```

   Or build and start production mode:

   ```
   npm run build
   npm run start
   
   ```

## Target Market & Pricing

Built for **independent, mid-sized dine-in restaurants, family dining, and cafes** running multiple kitchen stations without wanting heavy hardware lock-in or per-order commissions.

* **Pakistan (SaaS):** PKR 7,500 – 12,000 / month per branch

* **Global (SaaS):** \$39 – $79 / month per location (all-in QR + KDS + loyalty)
