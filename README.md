# DIGIX — PLAY. BUY. UNLOCK.

Premium digital gaming products reseller platform for Algeria and international customers.

## What is implemented

- **Storefront** — home, store with search/filter/sort, categories, product details with variants (region/currency/stock), cart, Chargily Pay checkout.
- **Accounts** — Supabase Auth sign up/sign in/sign out, password reset, customer dashboard, orders, secure order detail, digital library, support tickets.
- **Order engine** — full order lifecycle, idempotency keys, duplicate-order protection, Chargily Pay webhook verification and reconciliation, supplier selection, status history.
- **SmartBuy engine** — filters by region/stock/currency/margin, ranks by margin + reliability + speed, blocks unsafe or negative-margin purchases, emergency stop.
- **Supplier architecture** — manual fulfillment adapter (live path). Xsolla and Digital Codes adapters are declared but unconfigured and require official documentation/credentials before use.
- **Pricing & profit intelligence** — integer minor-unit arithmetic only (1 DZD = 100 minor units). Estimated contribution is distinguished from realized ledger entries.
- **Secure delivery** — AES-256-GCM encryption at rest, server-only decryption, ownership checks, reveal limit (3), masking, audit logging.
- **Admin panel** — overview, orders (reconcile / request refund / approve refund / manual fulfillment), products, suppliers, pricing/SmartBuy simulator, customers, transactions, audit logs, automation settings.
- **Security** — Supabase Auth + RLS, server-side authorization, Zod validation, HMAC webhook signature verification, rate limiting, audit logs.
- **Database** — PostgreSQL/Supabase migrations with schema, constraints, indexes, RLS and a DZD seed catalog.

## Tech stack

- Next.js 15 (App Router) · React 19 · TypeScript strict · Tailwind CSS v4 · Lucide React
- Supabase (Auth + PostgreSQL + RLS)
- Chargily Pay (DZD checkout + webhook)
- Vitest for unit tests, Playwright for E2E

## Quick start (local)

```bash
npm install
cp .env.example .env.local
# fill .env.local, then apply migrations in Supabase SQL Editor
npm run dev                  # http://localhost:3000
```

Required env vars (see `.env.example`): `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `APP_ENCRYPTION_KEY` (32+ chars), `CHARGILY_SECRET_KEY`, `CHARGILY_MODE=test`.

Scripts:

```bash
npm run typecheck   # tsc --noEmit
npm run test        # vitest run
npm run build       # production build
npm run start       # start production server
npm run test:e2e    # Playwright (run `npx playwright install chromium` once)
```

## Database setup

1. Create a Supabase project and copy URL/keys to `.env.local`.
2. Apply migrations in order in the Supabase SQL Editor:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_catalog_seed.sql`
3. Create an admin account by signing up in the app, then promote it in SQL:

```sql
update public.profiles
set role = 'super_admin'
where email = 'you@yourdomain.com';
```

The seed catalog uses DZD prices (minor units in DB, whole DZD shown in UI). Verify/adjust prices, stock and margins before launch.

## Payments (Chargily Pay)

- Currency: DZD only (Chargily Pay v2 requirement). Amounts sent to Chargily are whole dinars.
- Checkout is created server-side via `POST /checkouts`; the server stores `payments.provider_reference = checkout.id`.
- Webhook endpoint: `POST /api/webhooks/payment`. Configure the webhook URL in your Chargily Pay app to `https://YOUR_DOMAIN/api/webhooks/payment`.
- Signature: the handler verifies the `signature` header as HMAC-SHA256 of the raw request body using `CHARGILY_SECRET_KEY`.
- Idempotency: webhook events are deduped by `payment_webhook_events.id`; repeated events do not double-credit or double-fulfill.
- Reconciliation: admins can reconcile a pending order from the admin panel (`GET /checkouts/{id}`).
- Refunds: approving a refund updates DIGIX records/ledger only. Return funds to the customer from the Chargily Pay merchant dashboard.

## Manual fulfillment

There is no automated supplier API connected. After a confirmed payment, SmartBuy selects an eligible supplier offer and moves the order to `FULFILLMENT_PENDING` / `MANUAL_REVIEW`. An operator buys the code from the supplier, then records the key in **Admin → Orders → Fulfill manually**. The key is encrypted at rest (AES-256-GCM) and revealed to the customer in their library (max 3 reveals, audited).

## Project layout

```
src/
  app/                 # storefront, account, admin, API routes, auth callback
  components/          # UI components
  lib/                 # domain logic: auth, catalog, order-service, chargily, smartbuy,
                       # delivery, supplier-adapters, validation, supabase clients
  types/               # shared TypeScript domain types
supabase/migrations/   # 0001 schema/RLS, 0002 DZD catalog seed
docs/                  # ARCHITECTURE, SECURITY, SUPPLIERS, DEPLOYMENT
```

## Financial precision

All money is stored and calculated in **integer minor units** (DZD centimes). No floating-point arithmetic is used for financial calculations. Contribution breakdown:

```
retail revenue
- supplier acquisition cost
- payment fees (bps + fixed)
- FX/conversion fees (bps)
- refund reserve (bps)
- other variable costs
= estimated contribution
```

Realized ledger entries are recorded on confirmed payment (`sale`), manual fulfillment (`supplier_purchase`) and refund approval (`refund`).

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Security](docs/SECURITY.md)
- [Supplier integration](docs/SUPPLIERS.md)
- [Deployment](docs/DEPLOYMENT.md)

## Before commercial launch

- [ ] Review and set real DZD prices, stock and margins in the catalog.
- [ ] Set strong `APP_ENCRYPTION_KEY` and keep it secret/backed up (lost key = undeliverable stored keys).
- [ ] Configure Chargily Pay live key (`CHARGILY_MODE=live`) and webhook URL on a public HTTPS domain.
- [ ] Promote at least one real super admin and remove any test accounts.
- [ ] Verify product imagery/licensing and legal pages (Terms/Privacy/Refund) for Algeria/EU/international markets.
- [ ] Add monitoring/alerting and back up the Supabase database.
- [ ] Only connect supplier APIs with official documentation and approved credentials.
