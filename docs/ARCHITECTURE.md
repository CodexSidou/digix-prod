# DIGIX Architecture

## Stack

- Next.js 15 App Router (server components + route handlers)
- Supabase Auth + PostgreSQL + RLS
- Chargily Pay (DZD) for checkout and webhook-confirmed payment status
- TypeScript strict, Tailwind v4

## Layers

```
Browser
  └─ Next.js pages/components (src/app, src/components)
       ├─ Cart state: localStorage (src/lib/cart-store.ts)
       └─ API route handlers (src/app/api/**)
            ├─ Session/auth (src/lib/auth.ts) — Supabase Auth + profiles.role
            ├─ Validation (src/lib/validation.ts) — Zod
            ├─ Order engine (src/lib/order-service.ts)
            │    ├─ Pricing/SmartBuy (src/lib/pricing.ts, src/lib/smartbuy.ts)
            │    ├─ Delivery crypto (src/lib/delivery.ts, AES-256-GCM)
            │    └─ Supplier adapters (src/lib/supplier-adapters.ts)
            ├─ Payments (src/lib/chargily.ts)
            └─ Catalog/support (src/lib/catalog.ts, src/lib/support.ts)
                 └─ Supabase admin client (service role, server-only)
```

Server-only modules use `import 'server-only'` and Node crypto; they are never imported by client components.

## Order lifecycle

```
PENDING → PAYMENT_PROCESSING → PAID → SUPPLIER_CHECK → PURCHASING
  → FULFILLMENT_PENDING → FULFILLED → DELIVERED
  → REFUND_PENDING → REFUNDED
  → CANCELLED / PURCHASE_FAILED / MANUAL_REVIEW
```

- **Checkout**: validates lines against DB catalog (active products only), enforces single DZD currency/region/stock, creates order + items + pending payment, creates Chargily checkout, stores `provider_reference` (checkout id) and `provider_checkout_url`, moves order to `PAYMENT_PROCESSING`. Idempotency key is unique per user; reused key returns the existing pending checkout URL or the existing order.
- **Payment confirmation**: webhook verifies HMAC-SHA256 signature (raw body + `CHARGILY_SECRET_KEY`), dedupes by `payment_webhook_events.id`, maps checkout by `payments.provider_reference`, then applies outcome. Only pending/processing payments can transition. Paid path records a `sale` transaction and triggers fulfillment.
- **Reconciliation**: admin action calls `GET /checkouts/{id}` and applies the same guarded outcome.
- **Fulfillment**: SmartBuy selects an eligible enabled offer. Manual adapter is the live path: order becomes `FULFILLMENT_PENDING`/`MANUAL_REVIEW` for operator action. Admin records delivered key → encrypted in `encrypted_keys`, `deliveries` row created, supplier purchase transaction recorded, status `FULFILLED` then `DELIVERED`.
- **Delivery reveal**: owner or staff with `orders.view` only; reveal count is incremented optimistically (`max_reveals` enforced), decryption is server-side, audit logged.
- **Refunds**: request creates refund record + `REFUND_PENDING`. Approval updates refund/payment/order records and inserts a negative `refund` transaction. Actual money return is performed by the operator in the Chargily Pay dashboard.

## Data model

Migrations: `supabase/migrations/0001_init.sql`, `0002_catalog_seed.sql`.

Core tables: profiles, categories, products, product_variants, suppliers, supplier_offers, supplier_price_history, orders, order_items, order_status_history, payments, payment_webhook_events, transactions, deliveries, encrypted_keys, refunds, audit_logs, support_tickets, notifications, pricing_rules, system_settings.

- Money is `bigint` minor units (DZD centimes).
- `orders(user_id, idempotency_key)` is unique.
- `payment_webhook_events.id` primary key dedupes provider events.
- RLS is enabled on all tables; customers can read only their own orders/payments/deliveries/refunds/tickets. Staff access is role-based via `profiles.role` helper functions.

## Configuration

See `.env.example`. The app fails clearly when Supabase/Chargily/encryption keys are missing (setup notices or 503 errors) rather than pretending success.