-- Register Muwarid reseller MCP supplier in DIGIX.
-- Idempotent: safe to run multiple times.

insert into public.suppliers (name, slug, adapter, enabled, status, reliability_score, supports_refund, notes) values
  (
    'Muwarid Reseller MCP',
    'muwarid',
    'muwarid',
    true,
    'healthy',
    95,
    false,
    'Automated reseller MCP API (DZD wallet). Requires MUWARID_API_KEY and MUWARID_WEBHOOK_SECRET. SKU format: Muwarid product_id.'
  )
on conflict (slug) do nothing;
