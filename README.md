# Supremo Nutrition: storefront, admin and API

A full e-commerce platform for Supremo Nutrition's sports supplements:

- a Next.js storefront
- a customer dashboard
- an admin panel
- a FastAPI backend on PostgreSQL

Its architecture follows the Dermisque project, adapted for a UK store. Prices are in GBP with VAT included, and card payments go through Stripe.

| Part | Stack | Port |
| --- | --- | --- |
| Storefront + admin (`frontend/`) | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Motion (Framer Motion) | **3200** |
| API (`backend/`) | Python 3.12+, FastAPI, SQLAlchemy 2, Pydantic 2 | **8010** |
| Database | PostgreSQL 17 (Docker) | **5460** |

## Quick start

```bash
# 1. Database
cp .env.example .env                  # set POSTGRES_PASSWORD
docker compose up -d                  # starts the supremo-db container

# 2. API
cd backend
python -m venv .venv
.venv/Scripts/activate                # Windows. On macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env                  # set DATABASE_URL (same password) and a long random JWT_SECRET
python -m app.seed --demo             # catalogue, roles, coupons, banners, pages, demo orders
uvicorn app.main:app --port 8010 --reload --reload-dir app

# 3. Storefront
cd ../frontend
npm install
cp .env.example .env                  # JWT_SECRET must equal the backend's
npm run dev                           # http://localhost:3200
```

`python -m app.seed` can be re-run safely: it adds only what is missing. `--demo` also creates 12 demo customers and about 60 days of orders, so the dashboard charts have data.

### Logins created by the seed

| Role | Email | Password |
| --- | --- | --- |
| Super Admin | `ADMIN_EMAIL` from `backend/.env` | `ADMIN_PASSWORD` from `backend/.env` |
| Store Manager | manager@supremonutrition.com | Manager@12345 |
| Customer | demo@supremonutrition.com | Demo@12345 |

**Change these passwords before going live.**

## Payments

- **Stripe.** Set `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY` in `backend/.env`. Checkout then shows the Stripe Payment Element (cards, Apple Pay, Google Pay and so on). The API creates the PaymentIntent and checks before it creates an order that:
  - the payment belongs to the customer,
  - the payment succeeded,
  - the amount and currency match.

  If the amount doesn't match, or the order fails, the payment is refunded automatically.
- **Demo gateway.** This is used when the Stripe keys are empty. Use card `4242 4242 4242 4242` with any future expiry and CVC; `4000 0000 0000 0002` is declined. Payments are signed with a key derived from `JWT_SECRET` and can be used only once.
- **Cash on delivery.** Off by default. Turn it on in Admin → Settings.

## Emails

Transactional emails are SMTP and send in the background, and every send is recorded in `email_log`:
- welcome
- password reset
- order confirmation and status updates
- cancellation, refund and returns
- abandoned-bag reminders
- admin alerts for new orders, messages, returns and low stock

Set `MAIL_ENABLED=true` and the `SMTP_*` values to send them. Admin → Emails previews every template and can send a test.

## What's included

**Storefront**
- Homepage: hero carousel, category bento, shop-by-goal, tabbed products, formula spotlight
- Shop: instant search (`/` or Ctrl+K), filters (category, goal, price, flavour, stock, vegan, rating), sorting and pagination
- Product pages: gallery with zoom, swipe and lightbox; flavour and size selection; reviews; related products; JSON-LD
- Bag drawer and bag page with live server pricing, discount codes and a free-delivery meter
- Wishlist, which syncs to the account
- Three-step checkout with saved addresses, delivery options and Stripe or demo payment
- Order confirmation
- Offers, contact and CMS policy pages
- SEO: sitemap, robots and metadata

**Customer account**
- Overview
- Orders with a tracking timeline, cancellation, returns, buy again and a printable invoice
- Returns
- Address book
- Profile and password

**Admin** (`/admin`, staff only, with role-based permissions)
- Analytics dashboard
- Products and variants, categories, inventory and stock movements
- Orders: status flow, tracking, refunds and CSV export
- Payments and refunds
- Returns
- Customers
- Coupons
- Banners and CMS pages
- Messages and subscribers
- Shipping methods and store settings
- Staff and roles
- Audit log
- Email templates

## Project layout

```
backend/app/
  main.py            app, CORS, routers, abandoned-bag loop
  models.py          SQLAlchemy models
  schemas.py         Pydantic I/O (camelCase JSON)
  routers/           auth, catalog, account, checkout, content, admin_*
  pricing.py         bag pricing, coupons, shipping, VAT (the only place totals are calculated)
  inventory.py       atomic stock take/put-back with a movement ledger
  payments.py        Stripe + demo gateway
  orders.py          order numbers, events, refunds, cancellation
  emails/            SMTP sender, templates, notification triggers
  seed.py, data/catalog.json
frontend/src/
  app/(store)        storefront and account pages
  app/(auth)         login, register, password recovery
  app/admin          admin panel
  app/actions        server actions → API (the session cookie stays httpOnly)
  components/        ui, store, product, shop, checkout, account, admin
  lib/               api client, session, queries, types, utils
  store/             zustand bag and wishlist (persisted)
  proxy.ts           route protection
```

The browser never calls the API directly. Pages and server actions call it with the user's token, which is stored in an httpOnly cookie (`sn_session`). The API re-checks permissions on every request.

## Content

The product names, descriptions, images and prices come from supremonutrition.com, with the owner's permission to reuse them. The images were converted to optimised WebP. No reviews, ratings or "compare at" prices were invented: reviews come only from real customers.

## Production notes

- Build the storefront with `npm run build && npm start`. Run the API under a process manager, e.g. `uvicorn app.main:app --workers 4`.
- Set `NEXT_PUBLIC_SITE_URL`, `SITE_URL`, `PUBLIC_URL` and `CORS_ORIGINS` to the real domains.
- Use Stripe live keys, real SMTP credentials and a strong `JWT_SECRET`, and change the seeded passwords.
- Product uploads go to `backend/uploads/`. Put that folder on persistent storage, or serve it from a CDN.
