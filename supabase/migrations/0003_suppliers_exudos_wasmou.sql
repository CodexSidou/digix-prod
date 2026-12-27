-- Register Exudos and Wasmou reseller suppliers in DIGIX.
-- Idempotent: safe to run multiple times.

insert into public.suppliers (name, slug, adapter, enabled, status, reliability_score, supports_refund, notes) values
  (
    'Exudos Reseller API',
    'exudos',
    'exudos',
    true,
    'healthy',
    95,
    false,
    'Automated reseller API (EUR balance). Requires EXUDOS_API_KEY in server environment. SKU format: productId:variantId.'
  ),
  (
    'Wasmou Reseller API',
    'wasmou',
    'wasmou',
    true,
    'unconfigured',
    90,
    false,
    'Reseller API (DZD balance & catalog connected). Requires WASMOU_API_KEY and WASMOU_ORDER_ENDPOINT for automated ordering. SKU format: productId:variantId.'
  )
on conflict (slug) do nothing;
