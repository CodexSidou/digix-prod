-- DIGIX initial schema (PostgreSQL / Supabase)
-- Money is stored in integer minor units (e.g. cents). Currency codes are ISO 4217.
-- All tables use Row Level Security (RLS). Service-role server code bypasses RLS.

create extension if not exists "pgcrypto";

-- ============================ Roles & profiles ============================
create table if not exists public.roles (
  name text primary key check (name in ('customer', 'support', 'manager', 'super_admin')),
  description text not null
);

insert into public.roles (name, description) values
  ('customer', 'Store customer'),
  ('support', 'Support agent: view orders/deliveries, request refunds'),
  ('manager', 'Operations manager: manage catalog, suppliers, refunds, pricing'),
  ('super_admin', 'Full access including automation and user roles')
on conflict (name) do nothing;

create table if not exists public.permissions (
  id bigserial primary key,
  role_name text not null references public.roles(name) on delete cascade,
  permission text not null,
  unique (role_name, permission)
);

insert into public.permissions (role_name, permission) values
  ('customer', 'store.view'), ('customer', 'cart.manage'), ('customer', 'orders.own'), ('customer', 'delivery.own'), ('customer', 'support.create'),
  ('support', 'store.view'), ('support', 'orders.view'), ('support', 'delivery.view'), ('support', 'refund.request'), ('support', 'support.manage'),
  ('manager', 'orders.manage'), ('manager', 'products.manage'), ('manager', 'suppliers.manage'), ('manager', 'refunds.approve'), ('manager', 'pricing.manage'), ('manager', 'audit.view'),
  ('super_admin', 'users.manage'), ('super_admin', 'automation.manage')
on conflict do nothing;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text not null default '',
  role text not null default 'customer' references public.roles(name),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Security-definer helpers to avoid recursive RLS on profiles.
create or replace function public.current_role_name()
returns text language sql stable security definer set search_path = public as $$
  select coalesce((select role from public.profiles where id = auth.uid()), 'customer');
$$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role_name() in ('support', 'manager', 'super_admin');
$$;

create or replace function public.is_manager()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role_name() in ('manager', 'super_admin');
$$;

create or replace function public.is_support()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role_name() in ('support', 'manager', 'super_admin');
$$;

create or replace function public.is_super_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select public.current_role_name() = 'super_admin';
$$;

-- ============================ Catalog ============================
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  icon text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  image_url text not null default '',
  category_id uuid not null references public.categories(id),
  platform text not null check (platform in ('PC','Steam','Xbox','PlayStation','Mobile','Cross-platform')),
  regions text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','active','archived')),
  featured boolean not null default false,
  activation_instructions text not null default '',
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  sku text not null unique,
  region text not null check (region in ('GLOBAL','EU','US','MENA','DZ')),
  currency text not null check (currency in ('EUR','USD','DZD')),
  retail_price_minor bigint not null check (retail_price_minor > 0),
  compare_at_minor bigint check (compare_at_minor is null or compare_at_minor > 0),
  stock_count integer not null default 0 check (stock_count >= 0),
  delivery_type text not null default 'instant' check (delivery_type in ('instant','manual')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_product_variants_product on public.product_variants(product_id);

-- ============================ Suppliers ============================
create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  adapter text not null,
  enabled boolean not null default false,
  status text not null default 'unconfigured' check (status in ('healthy','degraded','down','unconfigured')),
  reliability_score integer not null default 0 check (reliability_score between 0 and 100),
  supports_refund boolean not null default false,
  notes text not null default '',
  credentials_encrypted text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.supplier_offers (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references public.suppliers(id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  supplier_sku text not null,
  region text not null,
  currency text not null check (currency in ('EUR','USD','DZD')),
  cost_minor bigint not null check (cost_minor >= 0),
  stock integer not null default 0 check (stock >= 0),
  avg_delivery_seconds integer not null default 0,
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  unique (supplier_id, variant_id)
);
create index if not exists idx_supplier_offers_variant on public.supplier_offers(variant_id);

create table if not exists public.supplier_price_history (
  id bigserial primary key,
  offer_id uuid not null references public.supplier_offers(id) on delete cascade,
  old_cost_minor bigint,
  new_cost_minor bigint not null,
  recorded_at timestamptz not null default now()
);

-- ============================ Orders & payments ============================
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid not null references public.profiles(id),
  status text not null default 'PENDING' check (status in (
    'PENDING','PAYMENT_PROCESSING','PAID','SUPPLIER_CHECK','PURCHASING','PURCHASE_FAILED',
    'FULFILLMENT_PENDING','FULFILLED','DELIVERED','REFUND_PENDING','REFUNDED','CANCELLED','MANUAL_REVIEW'
  )),
  currency text not null check (currency in ('EUR','USD','DZD')),
  subtotal_minor bigint not null check (subtotal_minor >= 0),
  fees_minor bigint not null default 0 check (fees_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  payment_provider text not null default 'chargily',
  payment_status text not null default 'pending' check (payment_status in ('pending','processing','succeeded','failed','refunded')),
  idempotency_key text not null,
  supplier_transaction_ref text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create index if not exists idx_orders_user on public.orders(user_id);
create index if not exists idx_orders_status on public.orders(status);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid not null references public.products(id),
  variant_id uuid not null references public.product_variants(id),
  product_name text not null,
  variant_label text not null,
  quantity integer not null check (quantity between 1 and 10),
  unit_price_minor bigint not null check (unit_price_minor >= 0),
  currency text not null check (currency in ('EUR','USD','DZD')),
  region text not null
);
create index if not exists idx_order_items_order on public.order_items(order_id);

create table if not exists public.order_status_history (
  id bigserial primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_order_status_history_order on public.order_status_history(order_id);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  provider text not null,
  provider_reference text,
  provider_checkout_url text,
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null check (currency in ('EUR','USD','DZD')),
  status text not null check (status in ('pending','processing','succeeded','failed','refunded')),
  idempotency_key text,
  webhook_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_payments_order on public.payments(order_id);
create index if not exists idx_payments_provider_reference on public.payments(provider_reference);

-- Raw provider webhook events, keyed by the provider's event id, so retries are idempotent.
create table if not exists public.payment_webhook_events (
  id text primary key,
  provider text not null default 'chargily',
  event_type text not null,
  provider_reference text,
  received_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  user_id uuid references public.profiles(id),
  type text not null check (type in ('sale','refund','supplier_purchase','fee','adjustment')),
  amount_minor bigint not null,
  currency text not null check (currency in ('EUR','USD','DZD')),
  exchange_rate numeric(18,8),
  original_currency text,
  supplier_id uuid references public.suppliers(id),
  reference text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_transactions_order on public.transactions(order_id);

-- ============================ Delivery ============================
create table if not exists public.encrypted_keys (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  ciphertext text not null,
  key_version integer not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders(id) on delete cascade,
  delivered_at timestamptz,
  reveal_count integer not null default 0 check (reveal_count >= 0),
  max_reveals integer not null default 3 check (max_reveals >= 1),
  masked_preview text not null default '',
  created_at timestamptz not null default now()
);

-- ============================ Refunds ============================
create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  amount_minor bigint not null check (amount_minor >= 0),
  currency text not null check (currency in ('EUR','USD','DZD')),
  reason text not null default '',
  status text not null default 'requested' check (status in ('requested','approved','rejected','paid')),
  requested_by uuid references public.profiles(id),
  approved_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================ Supporting tables ============================
create table if not exists public.audit_logs (
  id bigserial primary key,
  actor_id uuid references public.profiles(id),
  actor_email text not null default '',
  action text not null,
  resource_type text not null,
  resource_id text not null,
  detail text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_audit_logs_created on public.audit_logs(created_at desc);

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id),
  order_id uuid references public.orders(id),
  subject text not null,
  message text not null,
  status text not null default 'open' check (status in ('open','pending','resolved','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type text not null,
  title text not null,
  body text not null default '',
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.pricing_rules (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  min_margin_percent numeric(5,2) not null default 8 check (min_margin_percent >= 0),
  payment_fee_bps integer not null default 250 check (payment_fee_bps >= 0),
  payment_fee_fixed_minor bigint not null default 25 check (payment_fee_fixed_minor >= 0),
  refund_reserve_bps integer not null default 200 check (refund_reserve_bps >= 0),
  max_order_amount_minor bigint not null default 5000000 check (max_order_amount_minor > 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.system_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

insert into public.system_settings (key, value) values
  ('automation', '{"auto_purchase_enabled": false, "emergency_stop": false, "min_margin_percent": 8, "max_order_amount_minor": 5000000, "daily_purchasing_limit_minor": 50000000, "default_currency": "DZD"}'::jsonb),
  ('rate_limits', '{"checkout_per_minute": 10, "login_per_minute": 20}'::jsonb)
on conflict (key) do nothing;

-- auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name, role)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', ''), 'customer')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================ Row Level Security ============================
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.suppliers enable row level security;
alter table public.supplier_offers enable row level security;
alter table public.supplier_price_history enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.payments enable row level security;
alter table public.payment_webhook_events enable row level security;
alter table public.transactions enable row level security;
alter table public.encrypted_keys enable row level security;
alter table public.deliveries enable row level security;
alter table public.refunds enable row level security;
alter table public.audit_logs enable row level security;
alter table public.support_tickets enable row level security;
alter table public.notifications enable row level security;
alter table public.pricing_rules enable row level security;
alter table public.system_settings enable row level security;

-- Profiles: users read/update own; staff read all; only super_admin changes roles.
create policy "profiles_select_own_or_staff" on public.profiles for select using (id = auth.uid() or public.is_staff());
create policy "profiles_update_own" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = public.current_role_name());
create policy "profiles_admin_manage" on public.profiles for all using (public.is_super_admin()) with check (public.is_super_admin());

-- Catalog is publicly readable when active; managers manage.
create policy "categories_public_read" on public.categories for select using (true);
create policy "categories_manager_write" on public.categories for all using (public.is_manager()) with check (public.is_manager());
create policy "products_public_read" on public.products for select using (status = 'active' or public.is_staff());
create policy "products_manager_write" on public.products for all using (public.is_manager()) with check (public.is_manager());
create policy "variants_public_read" on public.product_variants for select using (
  exists (select 1 from public.products p where p.id = product_id and (p.status = 'active' or public.is_staff()))
);
create policy "variants_manager_write" on public.product_variants for all using (public.is_manager()) with check (public.is_manager());

-- Suppliers & offers: never expose sensitive supplier data to customers.
create policy "suppliers_staff_read" on public.suppliers for select using (public.is_staff());
create policy "suppliers_manager_write" on public.suppliers for all using (public.is_manager()) with check (public.is_manager());
create policy "offers_staff_read" on public.supplier_offers for select using (public.is_staff());
create policy "offers_manager_write" on public.supplier_offers for all using (public.is_manager()) with check (public.is_manager());
create policy "price_history_staff_read" on public.supplier_price_history for select using (public.is_staff());
create policy "price_history_manager_write" on public.supplier_price_history for all using (public.is_manager()) with check (public.is_manager());

-- Orders: customers see own; staff see all; customers cannot write orders directly (server-side only).
create policy "orders_select_own_or_staff" on public.orders for select using (user_id = auth.uid() or public.is_staff());
create policy "orders_staff_update" on public.orders for update using (public.is_staff()) with check (public.is_staff());
create policy "order_items_select_own_or_staff" on public.order_items for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "order_status_history_select_own_or_staff" on public.order_status_history for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "payments_select_own_or_staff" on public.payments for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
-- Webhook events are written and read by the server (service role) only.
create policy "webhook_events_deny_all" on public.payment_webhook_events for all using (false) with check (false);
create policy "transactions_staff_read" on public.transactions for select using (public.is_manager());
create policy "transactions_manager_write" on public.transactions for all using (public.is_manager()) with check (public.is_manager());

-- Delivery secrets: never readable by browser clients. Server code uses service role and checks ownership.
create policy "encrypted_keys_deny_all" on public.encrypted_keys for all using (false) with check (false);
create policy "deliveries_select_own_or_staff" on public.deliveries for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);

create policy "refunds_select_own_or_staff" on public.refunds for select using (
  exists (select 1 from public.orders o where o.id = order_id and (o.user_id = auth.uid() or public.is_staff()))
);
create policy "refunds_staff_write" on public.refunds for all using (public.is_staff()) with check (public.is_staff());

create policy "audit_manager_read" on public.audit_logs for select using (public.is_manager() or public.is_support());
create policy "audit_server_write" on public.audit_logs for all using (false) with check (false);

create policy "tickets_select_own_or_staff" on public.support_tickets for select using (user_id = auth.uid() or public.is_staff());
create policy "tickets_insert_own" on public.support_tickets for insert with check (user_id = auth.uid());
create policy "tickets_staff_update" on public.support_tickets for update using (public.is_staff()) with check (public.is_staff());

create policy "notifications_select_own" on public.notifications for select using (user_id = auth.uid());
create policy "notifications_update_own" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "pricing_rules_manager_read" on public.pricing_rules for select using (public.is_manager());
create policy "pricing_rules_manager_write" on public.pricing_rules for all using (public.is_manager()) with check (public.is_manager());
create policy "system_settings_manager_read" on public.system_settings for select using (public.is_manager());
create policy "system_settings_super_admin_write" on public.system_settings for all using (public.is_super_admin()) with check (public.is_super_admin());
