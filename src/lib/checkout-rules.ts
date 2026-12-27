import type { Currency, Product, ProductVariant, Region } from '@/types';

export interface CheckoutSelection {
  variantId: string;
  quantity: number;
}

export interface ResolvedCheckoutLine {
  product: Product;
  variant: ProductVariant;
  quantity: number;
}

export type CheckoutValidation =
  | { ok: true; currency: Currency; subtotalMinor: number; lines: ResolvedCheckoutLine[] }
  | { ok: false; error: string };

/**
 * Validates a cart against live catalog rows. Prices and stock always come
 * from the database rows; client-supplied amounts are never used.
 */
export function validateOrderLines(
  items: CheckoutSelection[],
  resolved: Array<ResolvedCheckoutLine | null>,
  region: Region
): CheckoutValidation {
  if (items.length === 0) return { ok: false, error: 'Cart is empty.' };
  if (items.length > 20) return { ok: false, error: 'Too many items in one order.' };

  const lines: ResolvedCheckoutLine[] = [];
  for (let i = 0; i < items.length; i++) {
    const requested = items[i];
    const line = resolved[i];
    if (!line) return { ok: false, error: 'One or more products are no longer available.' };

    if (!Number.isInteger(requested.quantity) || requested.quantity < 1 || requested.quantity > 10) {
      return { ok: false, error: 'Invalid quantity.' };
    }

    const { product, variant } = line;
    if (variant.region !== region && variant.region !== 'GLOBAL') {
      return {
        ok: false,
        error: `${product.name} — ${variant.label} is not available for the selected region (${region}).`
      };
    }
    if (variant.stockCount < requested.quantity) {
      return { ok: false, error: `${product.name} — ${variant.label} has insufficient stock.` };
    }
    lines.push({ product, variant, quantity: requested.quantity });
  }

  const currencies = new Set(lines.map((l) => l.variant.currency));
  if (currencies.size !== 1) {
    return { ok: false, error: 'Mixed currencies are not supported in one order.' };
  }

  const currency = [...currencies][0] as Currency;
  const subtotalMinor = lines.reduce((sum, l) => sum + l.variant.retailPriceMinor * l.quantity, 0);
  return { ok: true, currency, subtotalMinor, lines };
}

/** Chargily Pay expects a whole DZD amount (no centimes) for DZD-only checkouts. */
export function toChargilyAmount(
  totalMinor: number,
  currency: Currency
): { ok: true; amount: number } | { ok: false; error: string } {
  if (currency !== 'DZD') {
    return { ok: false, error: 'Chargily Pay supports DZD orders only. This order uses a different currency.' };
  }
  if (!Number.isInteger(totalMinor) || totalMinor <= 0) {
    return { ok: false, error: 'Invalid order total.' };
  }
  if (totalMinor % 100 !== 0) {
    return { ok: false, error: 'Order total must be a whole DZD amount.' };
  }
  return { ok: true, amount: totalMinor / 100 };
}
