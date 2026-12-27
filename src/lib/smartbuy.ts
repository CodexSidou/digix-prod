import type { PurchaseDecision, Supplier, SupplierOffer } from '@/types';
import { calculateContribution, isMarginAcceptable } from './pricing';

export interface SmartBuyInput {
  retailMinor: number;
  currency: 'EUR' | 'USD' | 'DZD';
  region: string;
  offers: SupplierOffer[];
  suppliers: Supplier[];
  minMarginPercent: number;
  paymentFeeBps?: number;
  paymentFeeFixedMinor?: number;
  fxFeeBps?: number;
  refundReserveBps?: number;
  otherCostMinor?: number;
  autoPurchaseEnabled: boolean;
  maxOrderAmountMinor: number;
}

export function selectBestOffer(input: SmartBuyInput): PurchaseDecision {
  if (input.retailMinor > input.maxOrderAmountMinor) {
    return {
      selected: null,
      ranked: [],
      reason: 'Order amount exceeds maximum allowed purchase amount.',
      blocked: true
    };
  }

  const supplierById = new Map(input.suppliers.map((s) => [s.id, s]));
  const eligible = input.offers.filter((o) => {
    const s = supplierById.get(o.supplierId);
    if (!s || !s.enabled || !o.enabled) return false;
    if (o.region !== input.region) return false;
    if (o.stock < 1) return false;
    if (o.currency !== input.currency) return false;
    return true;
  });

  const evaluated = eligible
    .map((o) => {
      const profit = calculateContribution({
        retailMinor: input.retailMinor,
        supplierCostMinor: o.costMinor,
        paymentFeeBps: input.paymentFeeBps ?? 250,
        paymentFeeFixedMinor: input.paymentFeeFixedMinor ?? 25,
        fxFeeBps: input.fxFeeBps ?? 0,
        refundReserveBps: input.refundReserveBps ?? 200,
        otherCostMinor: input.otherCostMinor ?? 0
      });
      const marginOk = isMarginAcceptable(profit.contributionMinor, input.retailMinor, input.minMarginPercent);
      const speedScore = Math.max(0, 100 - Math.round(o.avgDeliverySeconds / 6));
      const marginScore = Math.max(0, Math.min(100, Math.round(profit.marginBps / 20)));
      const score = Math.round(marginScore * 0.45 + o.reliabilityScore * 0.35 + speedScore * 0.2);
      const reason = marginOk
        ? `margin ${(profit.marginBps / 100).toFixed(2)}%, reliability ${o.reliabilityScore}, delivery ${o.avgDeliverySeconds}s`
        : `rejected: margin ${(profit.marginBps / 100).toFixed(2)}% below minimum ${input.minMarginPercent}%`;
      return { ...o, netMinor: profit.contributionMinor, score, reason, marginOk };
    });

  const passing = evaluated.filter((o) => o.marginOk && o.netMinor > 0).sort(
    (a, b) => b.score - a.score || b.netMinor - a.netMinor || a.avgDeliverySeconds - b.avgDeliverySeconds
  );
  if (passing.length === 0) {
    return {
      selected: null,
      ranked: [],
      reason: 'No eligible supplier offer met region, stock, currency, margin and safety requirements.',
      blocked: true
    };
  }
  const ranked = passing.map((o) => ({
    id: o.id,
    supplierId: o.supplierId,
    supplierName: o.supplierName,
    productId: o.productId,
    variantId: o.variantId,
    supplierSku: o.supplierSku,
    region: o.region,
    costMinor: o.costMinor,
    currency: o.currency,
    stock: o.stock,
    reliabilityScore: o.reliabilityScore,
    avgDeliverySeconds: o.avgDeliverySeconds,
    enabled: o.enabled,
    netMinor: o.netMinor,
    score: o.score,
    reason: o.reason
  }));
  const selected = ranked[0];
  return {
    selected,
    ranked,
    reason: `Selected ${selected.supplierName} (${selected.reason}). ${
      input.autoPurchaseEnabled ? 'Auto-purchase is enabled.' : 'Auto-purchase is disabled; manual approval required.'
    }`,
    blocked: !input.autoPurchaseEnabled
  };
}
