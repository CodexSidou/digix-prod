import { describe, expect, it } from 'vitest';
import { selectBestOffer } from './smartbuy';
import type { Supplier, SupplierOffer } from '@/types';

const suppliers: Supplier[] = [
  { id: 'sup_manual', name: 'Direct Fulfillment (Manual)', slug: 'manual', adapter: 'manual', enabled: true, status: 'healthy', reliabilityScore: 100, supportsRefund: false, notes: '' },
  { id: 'sup_xsolla', name: 'Xsolla', slug: 'xsolla', adapter: 'xsolla', enabled: false, status: 'unconfigured', reliabilityScore: 95, supportsRefund: true, notes: '' }
];

const offers: SupplierOffer[] = [
  { id: 'o1', supplierId: 'sup_manual', supplierName: 'Direct Fulfillment (Manual)', productId: 'p1', variantId: 'v_steam_20_dzd', supplierSku: '1:10', region: 'GLOBAL', costMinor: 185000, currency: 'DZD', stock: 999, reliabilityScore: 100, avgDeliverySeconds: 300, enabled: true },
  { id: 'o2', supplierId: 'sup_manual', supplierName: 'Direct Fulfillment (Manual)', productId: 'p1', variantId: 'v_steam_20_dzd', supplierSku: '1:10', region: 'GLOBAL', costMinor: 190000, currency: 'DZD', stock: 999, reliabilityScore: 100, avgDeliverySeconds: 900, enabled: true },
  { id: 'o3', supplierId: 'sup_manual', supplierName: 'Direct Fulfillment (Manual)', productId: 'p1', variantId: 'v_steam_20_usd', supplierSku: '1:11', region: 'US', costMinor: 1800, currency: 'USD', stock: 999, reliabilityScore: 100, avgDeliverySeconds: 900, enabled: true }
];

describe('SmartBuy', () => {
  it('selects an eligible offer with positive margin', () => {
    const d = selectBestOffer({
      retailMinor: 220000,
      currency: 'DZD',
      region: 'GLOBAL',
      offers: offers.filter((o) => o.variantId === 'v_steam_20_dzd'),
      suppliers,
      minMarginPercent: 8,
      autoPurchaseEnabled: false,
      maxOrderAmountMinor: 5000000
    });
    expect(d.selected).not.toBeNull();
    expect(d.selected?.netMinor ?? 0).toBeGreaterThan(0);
    expect(d.selected?.id).toBe('o1');
    expect(d.blocked).toBe(true);
  });

  it('never selects when margin is negative', () => {
    const badOffers = [{ ...offers[0], costMinor: 99999999 }];
    const d = selectBestOffer({
      retailMinor: 220000,
      currency: 'DZD',
      region: 'GLOBAL',
      offers: badOffers,
      suppliers,
      minMarginPercent: 8,
      autoPurchaseEnabled: false,
      maxOrderAmountMinor: 5000000
    });
    expect(d.selected).toBeNull();
    expect(d.blocked).toBe(true);
  });

  it('filters by region and currency', () => {
    const d = selectBestOffer({
      retailMinor: 2400,
      currency: 'USD',
      region: 'US',
      offers,
      suppliers,
      minMarginPercent: 5,
      autoPurchaseEnabled: false,
      maxOrderAmountMinor: 5000000
    });
    expect(d.selected?.region).toBe('US');
    expect(d.selected?.currency).toBe('USD');
  });

  it('blocks orders over maximum amount', () => {
    const d = selectBestOffer({
      retailMinor: 6000000,
      currency: 'DZD',
      region: 'GLOBAL',
      offers,
      suppliers,
      minMarginPercent: 8,
      autoPurchaseEnabled: false,
      maxOrderAmountMinor: 5000000
    });
    expect(d.selected).toBeNull();
    expect(d.reason).toMatch(/maximum/);
  });

  it('ranks by score, not cheapest cost alone', () => {
    const d = selectBestOffer({
      retailMinor: 220000,
      currency: 'DZD',
      region: 'GLOBAL',
      offers: offers.filter((o) => o.variantId === 'v_steam_20_dzd'),
      suppliers,
      minMarginPercent: 8,
      autoPurchaseEnabled: false,
      maxOrderAmountMinor: 5000000
    });
    expect(d.ranked.length).toBe(2);
    expect(d.ranked[0].score).toBeGreaterThanOrEqual(d.ranked[1].score);
  });
});
