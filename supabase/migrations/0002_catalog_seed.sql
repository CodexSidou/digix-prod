-- DIGIX starter catalog (DZD).
-- Every variant is fulfilled manually by an operator: after payment is confirmed,
-- buy the item from the supplier, then record the delivered key in Admin -> Orders.
-- Prices are stored in minor units (1 DZD = 100 minor). All retail prices are whole dinars.
-- Image URLs point to Unsplash photographs (Unsplash License) and are only illustrations;
-- replace them with your own licensed product art before launch.

insert into public.categories (name, slug, description, icon) values
  ('PC Games', 'pc-games', 'Activation keys for PC platforms.', 'monitor'),
  ('Steam Gift Cards', 'steam-gift-cards', 'Steam wallet codes for top-ups.', 'gift'),
  ('Xbox', 'xbox', 'Xbox gift cards and subscriptions.', 'gamepad-2'),
  ('PlayStation', 'playstation', 'PlayStation Store cards and subscriptions.', 'joystick'),
  ('Gaming Top-Ups', 'gaming-top-ups', 'In-game currency top-ups loaded by our team.', 'zap')
on conflict (slug) do nothing;

insert into public.suppliers (name, slug, adapter, enabled, status, reliability_score, supports_refund, notes) values
  ('Direct Fulfillment (Manual)', 'direct-fulfillment-manual', 'manual', true, 'healthy', 100, false,
   'Operator purchases each paid order from an authorized supplier and records the delivered key in Admin -> Orders. Automated API purchasing is not connected.')
on conflict (slug) do nothing;

insert into public.products (name, slug, description, image_url, category_id, platform, regions, status, featured, activation_instructions, tags)
select v.name, v.slug, v.description, v.image_url, c.id, v.platform, v.regions, 'active', v.featured, v.activation_instructions, v.tags
from (values
  (
    'Elden Ring (PC Key)',
    'elden-ring-pc-key',
    'Venture into the Lands Between with an official PC activation key. The key is delivered manually once payment is confirmed. Check the region of the variant you buy before ordering.',
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&q=80&auto=format&fit=crop',
    'pc-games',
    'PC',
    array['GLOBAL', 'EU']::text[],
    true,
    'Open Steam > Games > Activate a Product on Steam and enter the key. Region restrictions apply as shown on the variant.',
    array['rpg', 'soulslike', 'popular']::text[]
  ),
  (
    'EA SPORTS FC 25 (PC Key)',
    'ea-sports-fc-25-pc-key',
    'The latest football season with clubs, leagues and Ultimate Team. PC activation key delivered manually once payment is confirmed.',
    'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&q=80&auto=format&fit=crop',
    'pc-games',
    'PC',
    array['GLOBAL']::text[],
    true,
    'Redeem the key on the EA App or Steam as indicated on your delivered code. Check the region before purchase.',
    array['sports', 'football']::text[]
  ),
  (
    'Cyberpunk 2077 (PC Key)',
    'cyberpunk-2077-pc-key',
    'Open-world action RPG set in Night City. GOG PC key delivered manually once payment is confirmed.',
    'https://images.unsplash.com/photo-1538481199705-c710c4e965fc?w=800&q=80&auto=format&fit=crop',
    'pc-games',
    'PC',
    array['GLOBAL']::text[],
    false,
    'Redeem at gog.com > Games > Redeem code. Keys are region-specific where indicated.',
    array['rpg', 'open-world']::text[]
  ),
  (
    'Steam Gift Card',
    'steam-gift-card',
    'Top up your Steam Wallet with a region-specific code. Codes are delivered manually once payment is confirmed.',
    'https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=800&q=80&auto=format&fit=crop',
    'steam-gift-cards',
    'Steam',
    array['EU']::text[],
    true,
    'Steam > Account Details > Add funds to your Steam Wallet > Redeem a Steam Gift Card or Wallet Code. The code region must match your Steam account country.',
    array['gift-card', 'steam', 'wallet']::text[]
  ),
  (
    'Xbox Gift Card',
    'xbox-gift-card',
    'Buy games, add-ons and apps from the Microsoft Store. Code delivered manually once payment is confirmed.',
    'https://images.unsplash.com/photo-1605901309584-818e25960a8f?w=800&q=80&auto=format&fit=crop',
    'xbox',
    'Xbox',
    array['EU']::text[],
    true,
    'Redeem at redeem.microsoft.com or on your Xbox console. The code region must match your Microsoft account country.',
    array['gift-card', 'xbox', 'microsoft']::text[]
  ),
  (
    'PlayStation Store Gift Card',
    'playstation-store-gift-card',
    'Top up your PlayStation Store wallet. Code delivered manually once payment is confirmed.',
    'https://images.unsplash.com/photo-1607853202273-797f1c22a38e?w=800&q=80&auto=format&fit=crop',
    'playstation',
    'PlayStation',
    array['EU']::text[],
    false,
    'PlayStation Store or console Settings > Users and Accounts > Account > Payment and Subscriptions > Redeem Codes. The code region must match your PlayStation Network country.',
    array['gift-card', 'playstation', 'psn']::text[]
  ),
  (
    'Valorant Points (MENA)',
    'valorant-points-mena',
    'Valorant Points top-up for MENA accounts. After payment, open a support ticket with your Riot ID (name#tag) and order reference. Our team loads the points manually once the payment is confirmed.',
    'https://images.unsplash.com/photo-1534423861386-85a16f5d13fd?w=800&q=80&auto=format&fit=crop',
    'gaming-top-ups',
    'PC',
    array['MENA']::text[],
    false,
    'Open a support ticket from your account with your Riot ID (name#tag) and order reference. Points are loaded to your account by our team; never share your password.',
    array['topup', 'valorant', 'riot']::text[]
  ),
  (
    'Xbox Game Pass Ultimate (1 Month)',
    'xbox-game-pass-ultimate-1m',
    'One month of Xbox Game Pass Ultimate: hundreds of games on console, PC and cloud. Global code delivered manually once payment is confirmed.',
    'https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=800&q=80&auto=format&fit=crop',
    'xbox',
    'Xbox',
    array['GLOBAL']::text[],
    true,
    'Redeem at redeem.microsoft.com or on your Xbox console. Works where Game Pass Ultimate is available.',
    array['subscription', 'game-pass', 'xbox']::text[]
  )
) as v(name, slug, description, image_url, category_slug, platform, regions, featured, activation_instructions, tags)
join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;

insert into public.product_variants (product_id, label, sku, region, currency, retail_price_minor, compare_at_minor, stock_count, delivery_type)
select p.id, v.label, v.sku, v.region, 'DZD', v.retail_price_minor, v.compare_at_minor, v.stock_count, 'manual'
from (values
  ('elden-ring-pc-key', 'Global Key', 'ER-PC-GLB', 'GLOBAL', 650000::bigint, 790000::bigint, 10),
  ('elden-ring-pc-key', 'Europe Key', 'ER-PC-EU', 'EU', 600000::bigint, null::bigint, 8),
  ('ea-sports-fc-25-pc-key', 'Global Key', 'FC25-PC-GLB', 'GLOBAL', 620000::bigint, 750000::bigint, 15),
  ('cyberpunk-2077-pc-key', 'Global GOG Key', 'CP77-PC-GLB', 'GLOBAL', 490000::bigint, null::bigint, 12),
  ('steam-gift-card', '€10 EUR (Europe)', 'STEAM-10-EUR', 'EU', 210000::bigint, 230000::bigint, 60),
  ('steam-gift-card', '€20 EUR (Europe)', 'STEAM-20-EUR', 'EU', 390000::bigint, 420000::bigint, 60),
  ('steam-gift-card', '€50 EUR (Europe)', 'STEAM-50-EUR', 'EU', 920000::bigint, 980000::bigint, 30),
  ('xbox-gift-card', '€10 EUR (Europe)', 'XBOX-10-EUR', 'EU', 210000::bigint, 230000::bigint, 50),
  ('xbox-gift-card', '€25 EUR (Europe)', 'XBOX-25-EUR', 'EU', 480000::bigint, 520000::bigint, 40),
  ('playstation-store-gift-card', '€20 EUR (Europe)', 'PSN-20-EUR', 'EU', 390000::bigint, 420000::bigint, 40),
  ('playstation-store-gift-card', '€50 EUR (Europe)', 'PSN-50-EUR', 'EU', 920000::bigint, 980000::bigint, 20),
  ('valorant-points-mena', '1000 VP (MENA)', 'VAL-1000-MENA', 'MENA', 140000::bigint, null::bigint, 999),
  ('valorant-points-mena', '2050 VP (MENA)', 'VAL-2050-MENA', 'MENA', 270000::bigint, null::bigint, 999),
  ('xbox-game-pass-ultimate-1m', '1 Month Global', 'XGPU-1M-GLB', 'GLOBAL', 160000::bigint, 190000::bigint, 20)
) as v(product_slug, label, sku, region, retail_price_minor, compare_at_minor, stock_count)
join public.products p on p.slug = v.product_slug
on conflict (sku) do nothing;

insert into public.supplier_offers (supplier_id, variant_id, supplier_sku, region, currency, cost_minor, stock, avg_delivery_seconds, enabled)
select s.id, pv.id, 'MAN-' || pv.sku, pv.region, 'DZD', v.cost_minor, v.offer_stock, v.avg_delivery_seconds, true
from (values
  ('ER-PC-GLB', 550000::bigint, 10, 900),
  ('ER-PC-EU', 505000::bigint, 8, 900),
  ('FC25-PC-GLB', 520000::bigint, 15, 900),
  ('CP77-PC-GLB', 410000::bigint, 12, 900),
  ('STEAM-10-EUR', 175000::bigint, 60, 900),
  ('STEAM-20-EUR', 330000::bigint, 60, 900),
  ('STEAM-50-EUR', 790000::bigint, 30, 900),
  ('XBOX-10-EUR', 175000::bigint, 50, 900),
  ('XBOX-25-EUR', 405000::bigint, 40, 900),
  ('PSN-20-EUR', 330000::bigint, 40, 900),
  ('PSN-50-EUR', 790000::bigint, 20, 900),
  ('VAL-1000-MENA', 112000::bigint, 999, 1800),
  ('VAL-2050-MENA', 220000::bigint, 999, 1800),
  ('XGPU-1M-GLB', 132000::bigint, 20, 900)
) as v(sku, cost_minor, offer_stock, avg_delivery_seconds)
join public.product_variants pv on pv.sku = v.sku
join public.suppliers s on s.slug = 'direct-fulfillment-manual'
on conflict (supplier_id, variant_id) do nothing;
