# DIGIX Security

## Authentication & sessions

- Supabase Auth handles credentials, email confirmation and password reset.
- The server resolves the current user with `supabase.auth.getUser()` and loads role from `public.profiles`.
- Middleware refreshes Supabase SSR cookies; protected routes (`/account`, `/admin`) redirect when no session is present.
- Admin layout additionally requires the `orders.view` permission.

## Authorization

Roles: `customer`, `support`, `manager`, `super_admin` (permissions in `src/lib/auth.ts`, mirrored by DB roles/RLS).

Server-side checks:
- Checkout: authenticated + `orders.own`.
- Delivery reveal: owner, or staff with `orders.view`; reveal limit enforced.
- Support ticket create: authenticated + `support.create`.
- Admin orders/refunds/fulfillment: `orders.manage` / `refund.request` / `refunds.approve` as applicable.
- Settings/SmartBuy: `pricing.manage`.
- Audit log page: `audit.view`.

Never trust client-submitted prices, roles, order status or payment status. Totals and status transitions are computed server-side.

## Input validation

Zod schemas in `src/lib/validation.ts` validate auth, checkout, fulfillment, refund actions, settings and support tickets. Checkout quantity is integer 1–10, max 20 items.

## Rate limiting

In-memory per-user/IP rate limiting is applied to checkout, login, register, forgot-password and support ticket creation. Use a distributed store (Cloudflare KV/Upstash) for multi-instance production.

## Payments

- A frontend redirect is never proof of payment.
- Chargily webhook (`/api/webhooks/payment`) verifies `signature` as HMAC-SHA256 of the raw request body using `CHARGILY_SECRET_KEY`.
- Webhook events are deduped by `payment_webhook_events.id`.
- Payment/order status updates are guarded (only pending/processing payments can move to succeeded/failed).
- Reconciliation uses the Chargily `GET /checkouts/{id}` API.

## Delivery security

- Delivery secrets are encrypted at rest with AES-256-GCM (`APP_ENCRYPTION_KEY`, 32+ chars). Encryption/decryption happens server-side only.
- Keys are never logged, never stored in plaintext, and never exposed before delivery.
- Reveal is owner/staff restricted, limited (`max_reveals`), and audited.

## Database / RLS

- RLS is enabled on all tables (`0001_init.sql`).
- Customers can select only their own orders/items/status history/payments/deliveries/refunds/tickets. Support/manager roles have staff read access where needed.
- `encrypted_keys` has no client policies (service-role only).
- `payment_webhook_events` has no client policies (service-role only).
- `profiles` self-update policy prevents role escalation (role must remain unchanged).

## Secrets

- Store secrets only in environment variables / deployment secret manager. Never commit `.env.local`.
- Required secrets: Supabase service role key, Chargily secret key, `APP_ENCRYPTION_KEY`.
- If `APP_ENCRYPTION_KEY` is lost/rotated without re-encryption, stored encrypted keys cannot be decrypted.

## Audit

Audit log records settings changes, fulfillment, delivery reveals, refund actions, payment webhook outcomes and reconciliation.