import { describe, expect, it } from 'vitest';
import { toChargilyAmount, validateOrderLines } from './checkout-rules';
import { parseAutomationSettings } from './order-service';
import type { Product, ProductVariant } from '@/types';

const product: Product = {
  id: 'p1',
  name: 'Steam Gift Card',
  slug: 'steam-gift-card',
  description: '',
  image: 'https://example.com/image.jpg',
  categoryId: 'c1',
  platform: 'Steam',
  regions: ['GLOBAL'],
  status: 'active',
  featured: false,
  activationInstructions: '',
  tags: [],
  variants: []
};

const variant: ProductVariant = {
  id: 'v1',
  productId: 'p1',
  label: '20 USD',
  sku: 'steam-20',
  region: 'GLOBAL',
  currency: 'DZD',
  retailPriceMinor: 220000,
  stockCount: 10,
  deliveryType: 'manual'
};

describe('checkout rules', () => {
  it('rejects mixed currencies', () => {
    const other: ProductVariant = { ...variant, id: 'v2', currency: 'USD', retailPriceMinor: 2000 };
    const r = validateOrderLines(
      [
        { variantId: 'v1', quantity: 1 },
        { variantId: 'v2', quantity: 1 }
      ],
      [
        { product, variant, quantity: 1 },
        { product, variant: other, quantity: 1 }
      ],
      'GLOBAL'
    );
    expect(r.ok).toBe(false);
  });

  it('rejects region mismatch', () => {
    const r = validateOrderLines([{ variantId: 'v1', quantity: 1 }], [{ product, variant, quantity: 1 }], 'EU');
    expect(r.ok).toBe(false);
  });

  it('rejects out of stock variants', () => {
    const r = validateOrderLines(
      [{ variantId: 'v1', quantity: 1 }],
      [{ product, variant: { ...variant, stockCount: 0 }, quantity: 1 }],
      'GLOBAL'
    );
    expect(r.ok).toBe(false);
  });

  it('computes a DZD Chargily amount from minor units', () => {
    const r = toChargilyAmount(220000, 'DZD');
    expect(r).toEqual({ ok: true, amount: 2200 });
  });

  it('rejects non-DZD currencies for Chargily', () => {
    const r = toChargilyAmount(2000, 'USD');
    expect(r.ok).toBe(false);
  });
});

describe('parseAutomationSettings', () => {
  it('falls back to safe defaults for invalid values', () => {
    const s = parseAutomationSettings({ auto_purchase_enabled: 'yes', min_margin_percent: 'nope' });
    expect(s.autoPurchaseEnabled).toBe(false);
    expect(s.minProfitMarginPercent).toBe(8);
    expect(s.defaultCurrency).toBe('DZD');
  });

  it('parses valid settings', () => {
    const s = parseAutomationSettings({
      auto_purchase_enabled: true,
      emergency_stop: true,
      min_margin_percent: 12,
      max_order_amount_minor: 100000,
      daily_purchasing_limit_minor: 2000000,
      default_currency: 'DZD'
    });
    expect(s.autoPurchaseEnabled).toBe(true);
    expect(s.emergencyStop).toBe(true);
    expect(s.minProfitMarginPercent).toBe(12);
    expect(s.maxOrderAmountMinor).toBe(100000);
  });
});
