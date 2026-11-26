# Madhavan — online store

A complete, ready-to-browse e-commerce store for **electronics, clothing, groceries and household essentials**, priced in Indian Rupees. It opens fully populated: 80 products with original artwork, promotional banners, ratings, coupons, sample customers and orders — plus a working cart, test-mode checkout and an admin dashboard.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4 and SQLite — Node's built-in `node:sqlite` for database files, or a hosted libSQL/[Turso](https://turso.tech) database when one is configured.

**Live preview:** <https://madhavan-store.vercel.app> (browse-only — see [Deployment](#deployment)).

## Screenshots

| Home | Category with filters |
| --- | --- |
| ![Home page](docs/screenshots/home.jpg) | ![Electronics category with filters](docs/screenshots/category.jpg) |
| **Product with options** | **Cart with coupon** |
| ![Product page](docs/screenshots/product.jpg) | ![Cart with a coupon applied](docs/screenshots/cart.jpg) |
| **Test-mode payment** | **Order confirmed** |
| ![Simulated payment page](docs/screenshots/test-payment.jpg) | ![Order confirmation](docs/screenshots/order-confirmed.jpg) |
| **Admin dashboard** | **Admin product editor** |
| ![Admin dashboard](docs/screenshots/admin-dashboard.jpg) | ![Admin product form](docs/screenshots/admin-product.jpg) |

<p align="center"><img src="docs/screenshots/mobile-home.jpg" alt="Home page on a phone" width="260"></p>

## Quick start

Requires Node.js 22.15 or newer (the app uses Node's built-in SQLite module).

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. On first launch the app creates `data/demo.sqlite` and seeds it automatically, so the homepage, categories, search, cart and admin are populated straight away. You can also seed explicitly with `npm run db:seed`.

### Demo accounts

The sign-in page (`/login`) has one-click **Continue as demo shopper** and **Continue as demo admin** buttons (demo environment only). To sign in manually, use the emails and passwords in [`.env.example`](.env.example) — they are demo credentials for this local environment only. Eight demo shoppers exist (`*@example.com`, a reserved domain); the first one has past orders, a saved cart and a wishlist.

## What's in the demo store

| Area | Contents |
| --- | --- |
| Catalogue | 4 categories, 40 subcategories, 35 fictional brands, **80 products** (20 per category, 2 per subcategory) |
| Product data | ID, SKU, name, brand, category, subcategory, summary, description, highlights, specifications, tags, MRP, selling price, discount %, stock, availability, rating, review count, featured / new-arrival flags |
| Options | 112 variants (sizes, pack sizes, storage, switch types); some options have their own prices (e.g. basmati 1 kg vs 5 kg) and their own stock |
| Images | 160 original product images (packshot + "key features" infographic per product), 4 category tiles, 17 banners, category fallback images |
| Pricing | Market-style INR prices; 62 discounted and 18 regular-priced products; discount % is computed from MRP and selling price (rounded down) |
| Promotions | Hero carousel, 4 category promos, seasonal banner (chosen by date), discount campaigns, new-arrivals graphic, 8 coupons |
| Reviews | 662 **demo reviews** — always labelled "Demo review"/"Demo ratings" in the UI; customers can add their own (marked "Verified purchase" only after a real delivered order) |
| Demo data | 9 demo accounts, 10 addresses, 21 demo orders (`MDV-DEMO-…`) across every status, 3 saved carts, 12 wishlist items, inventory history |

Brands, products, reviews and sample orders are fictional demonstration data. Product artwork is original and generated locally — no third-party or brand assets are used.

## Features

- **Storefront:** home page with hero carousel, deals with countdown, category tiles, rails per category, coupons and brands; category pages; full-text search with live suggestions (prefix matching, synonyms via tags, exact SKU lookup); filters (subcategory, brand, price, rating, in stock, on sale) and sorting; product pages with gallery, option picker, stock status, specifications and reviews.
- **Cart:** guest carts (cookie) that merge into the account on sign-in, quantity limits by stock, coupon validation, free delivery above ₹499 (otherwise ₹49).
- **Checkout (test mode):** saved or new addresses (Indian states and PIN validation), **cash on delivery** or **online payment in test mode** — a simulated gateway page where you approve or decline. No card details are collected and no money moves.
- **Orders:** confirmation page, status timeline, customer cancellation (stock returned), order history.
- **Admin (`/admin`):** dashboard, products (create, edit, hide/publish, delete, options, image upload/reorder), orders (status workflow), inventory (restocks/adjustments with an audit log), coupons, review moderation, customers, banners.

Every amount is stored as integer **paise**, and one pricing module (`src/lib/pricing.ts`) computes cart, checkout and order totals, so the amount shown is the amount recorded.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server (auto-seeds an empty demo database) |
| `npm run db:seed` | Seed catalogue + demo data. Idempotent: inserts only what's missing, never duplicates or overwrites |
| `npm run db:seed:catalog` | Seed the catalogue only (no demo customers/orders/reviews) — allowed in production |
| `npm run db:reset` | Wipe the **demo** database and seed it again (refused for production databases) |
| `npm run db:status` | Show what's in the database |
| `npm run assets:generate` | Regenerate the original artwork into `public/images` and update the image mapping |
| `npm test` | Unit and integration tests (pricing, coupons, catalogue, seeding, order flow) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript |
| `npm run build` && `npm start` | Production build and server |

## Seeding safety

- Records are keyed by stable identifiers (category/brand slug, SKU, email, coupon code, `MDV-DEMO-…` order number, review key) and inserted with "insert if missing". Re-running never creates duplicates and never overwrites edits made in the admin.
- Demo records carry `is_demo = 1` and are labelled in the store and admin. Demo orders have payment "No payment taken" and never count as revenue.
- The database remembers which environment created it. With `APP_ENV=production` (or a production-stamped database), demo customers, orders and reviews are refused; use `db:seed:catalog` for catalogue-only seeding.

## Replacing product images

The central mapping [`src/data/product-images.json`](src/data/product-images.json) maps each SKU to its ordered images (first = main photo). To use your own photos, put them in `public/images/...` and edit the entry, then re-seed into a fresh database — no code changes needed. Images can also be changed per product in **Admin → Products** (upload PNG, JPEG, WebP, GIF or AVIF, up to 4 MB per save, or reference a path/URL). Missing or broken images fall back to a category placeholder automatically.

## Payments

Checkout runs in **test mode**. The online option goes to `/checkout/pay/[order]`, a simulated gateway. To accept real payments, replace the simulated step in `src/lib/data/orders.ts` (`completeTestPayment`) and the payment page with a payment provider's hosted checkout and webhook.

## Project structure

```
src/
  app/(store)/        storefront pages (home, category, search, product, cart, checkout, orders, account…)
  app/admin/          admin dashboard pages and server actions
  app/actions/        storefront server actions (cart, auth, checkout, account)
  components/         UI components (store, admin, shared)
  data/catalog/       the 80-product catalogue, categories and brands
  data/banners.ts     banner content and artwork layout (seasonal banners chosen by date)
  data/product-images.json   SKU → image mapping
  lib/art/            original SVG artwork generator
  lib/db/             database drivers (node:sqlite file or libSQL/Turso), schema and migrations
  lib/data/           data access (catalogue, cart, orders, reviews, admin…)
  lib/seed/           idempotent seed + demo customers, orders and reviews
  lib/pricing.ts      price, discount, coupon and delivery calculations
scripts/              db CLI and asset generator
tests/                Vitest suites
```

## Deployment

**Live preview:** <https://madhavan-store.vercel.app> (Vercel) — a **browse-only** showcase of the populated store.

### Current mode: browse-only preview

No hosted database is connected, so on Vercel each server instance creates its own temporary SQLite file in `/tmp` and seeds it on first use. Because Vercel runs several instances at once, anything that has to remember a visitor between requests can't work there. The store therefore switches itself to browse-only mode:

- **On:** home page, categories and filters, search, all 80 product pages with reviews and options, deals, new arrivals, offers.
- **Off (with a clear message):** sign-in, registration, cart, checkout, wishlist and the admin. Account, checkout and admin pages lead to a "turned off on this preview" page.

Browse-only mode is automatic for a temporary database and can be forced with `BROWSE_ONLY=true|false`. Everything works locally (`npm run dev`), including checkout and the admin.

### Making it fully work: connect a shared database

The code already supports a hosted libSQL database. With Turso's free plan via the Vercel Marketplace:

1. Accept Turso's terms on Vercel, then run
   `vercel integration add tursocloud/database --billing-plan starter --meta region=iad1 -e production -e preview`.
   This adds `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` to the project.
2. Pull the variables and seed the database once:
   ```bash
   vercel env pull .env.production.local --environment production
   npx tsx --env-file=.env.production.local scripts/db.ts seed
   ```
   (Keep the `DEMO_ADMIN_PASSWORD` line in `.env.production.local`, since it sets the admin password.)
3. Redeploy with `vercel deploy --prod`. With a shared database the store leaves browse-only mode by itself: shoppers get one-click demo sign-in, and the admin (`admin@example.com`) signs in with the `DEMO_ADMIN_PASSWORD` kept in your local `.env.production.local` (git-ignored, never uploaded) and stored on Vercel as a secret.

Admin image uploads already go to the project's Vercel Blob store (`BLOB_READ_WRITE_TOKEN`) when running on Vercel.

`db:reset` refuses to wipe a hosted database unless you add `--yes`.

### Other hosts

Any Node.js 22.15+ host with a persistent disk (a VM, or a container with a volume) runs the app as-is: it uses `DATABASE_PATH` and `UPLOAD_DIR` on local disk. For any public deployment, set `DEMO_ADMIN_QUICK_LOGIN=false` (or `DEMO_QUICK_LOGIN=false`) and change the demo passwords.
