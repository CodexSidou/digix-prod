# Deployment

Target: Cloudflare Workers (OpenNext) + Supabase (Free tier) + Chargily Pay.

## 1. Environment variables

Copy `.env.example` to `.env.local` (local) or configure deployment secrets.

Required:

```env
NEXT_PUBLIC_APP_URL=https://your-domain.example
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>   # server-only
APP_ENCRYPTION_KEY=<random 32+ char secret>    # server-only
PAYMENT_PROVIDER=chargily
CHARGILY_MODE=test                               # or live
CHARGILY_SECRET_KEY=<chargily-secret-key>       # server-only
```

Optional:

```env
NEXT_PUBLIC_APP_NAME=DIGIX
DATABASE_URL=postgresql://...                    # for direct SQL/migration tooling
NEXT_PUBLIC_SUPPORT_EMAIL=support@yourdomain.com
```

Never commit secrets. Use `wrangler secret put` for Cloudflare.

## 2. Supabase

1. Create a Supabase project.
2. Apply migrations in SQL Editor in order:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_catalog_seed.sql`
3. In Auth settings, configure Site URL and Redirect URLs to include:
   - `https://your-domain.example/auth/callback`
   - `http://localhost:3000/auth/callback` (local dev)
4. Create the first admin: sign up in the app, then run:

```sql
update public.profiles
set role = 'super_admin'
where email = 'you@yourdomain.com';
```

5. Verify RLS is enabled (migration does this). Keep service role key server-only.

## 3. Chargily Pay

1. Create/verify a Chargily Pay merchant account.
2. Use test mode first (`CHARGILY_MODE=test`, test secret key).
3. Configure webhook URL in Chargily app settings:
   - `https://your-domain.example/api/webhooks/payment`
4. The handler accepts POST JSON and verifies the `signature` header (HMAC-SHA256 of raw body using `CHARGILY_SECRET_KEY`).
5. Before going live, switch to live key and `CHARGILY_MODE=live` on a public HTTPS domain.

Chargily accepts DZD only. DIGIX stores money in minor units and sends whole-dinar amounts.

## 4. Cloudflare Workers

```bash
npm install
npx @opennextjs/cloudflare build
npx wrangler deploy
```

Notes:
- Set `nodejs_compat` if required by the runtime for `node:crypto` usage (verify before deploy).
- Workers Free has CPU/request limits; keep handlers lightweight.
- Supabase Free has size/inactivity limits.

## 5. Checks before deploying

```bash
npm run typecheck
npm run test
npm run build
```

E2E (optional): `npm run test:e2e` (needs Playwright Chromium installed). Configured-flow tests require `E2E_CONFIGURED=1` and test account env vars.

## 6. Go-live checklist

- [ ] Strong `APP_ENCRYPTION_KEY` set and backed up securely.
- [ ] Real DZD catalog prices/stock/margins reviewed.
- [ ] Chargily live key + webhook URL configured.
- [ ] Super admin account created; test accounts removed.
- [ ] Legal pages reviewed by qualified counsel.
- [ ] Product images/licensing verified.
- [ ] Supabase backups/monitoring enabled.
- [ ] Manual fulfillment operator process documented.