'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useMemo } from 'react';
import { Trash2, ShoppingBag, Minus, Plus, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react';
import type { Product } from '@/types';
import { useCart, updateQty, removeFromCart } from '@/lib/cart-store';
import { findVariant } from '@/lib/catalog-client';
import { formatMoneySmart } from '@/lib/utils';

export function CartView({ products }: { products: Product[] }) {
  const items = useCart();
  const rows = useMemo(
    () =>
      items
        .map((i) => {
          const found = findVariant(products, i.variantId);
          return found ? { item: i, product: found.product, variant: found.variant } : null;
        })
        .filter((r): r is NonNullable<typeof r> => r !== null),
    [items, products]
  );
  const removedItems = useMemo(
    () => items.filter((i) => !findVariant(products, i.variantId)),
    [items, products]
  );
  const subtotal = rows.reduce((s, r) => s + r.variant.retailPriceMinor * r.item.quantity, 0);
  const currency = rows[0]?.variant.currency ?? 'DZD';

  if (rows.length === 0) {
    return (
      <div className="surface-card rounded-3xl p-12 md:p-16 text-center max-w-2xl mx-auto">
        <div className="mx-auto h-16 w-16 rounded-2xl bg-emerald-50 border border-emerald-200 grid place-items-center text-emerald-700">
          <ShoppingBag size={28} />
        </div>
        <h2 className="section-title text-3xl text-slate-900 mt-5">Your cart is empty</h2>
        <p className="text-slate-600 mt-2 max-w-md mx-auto">
          Discover game keys, gift cards and authorized top-ups priced in Algerian dinars.
        </p>
        <Link href="/store" className="btn-primary mt-7 !px-6">
          Browse store <ArrowRight size={17} />
        </Link>
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-4">
        {removedItems.length > 0 && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-amber-800 flex items-center gap-2">
              <AlertTriangle size={16} className="shrink-0 text-amber-600" />
              <span>
                {removedItems.length} item{removedItems.length === 1 ? ' is' : 's are'} no longer available and will not be ordered.
              </span>
            </p>
            <button
              type="button"
              className="btn-secondary !py-1.5 !px-3 !text-xs"
              onClick={() => removedItems.forEach((i) => removeFromCart(i.variantId))}
            >
              Remove unavailable
            </button>
          </div>
        )}

        {rows.map(({ item, product, variant }) => (
          <div key={item.variantId} className="surface-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center">
            <Link href={`/product/${product.slug}`} className="relative h-24 w-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
              <Image src={product.image} alt={product.name} fill className="object-cover" sizes="80px" />
            </Link>

            <div className="flex-1 min-w-0">
              <Link href={`/product/${product.slug}`} className="font-semibold text-base text-slate-900 hover:text-[#059669] transition-colors line-clamp-1">
                {product.name}
              </Link>
              <p className="text-xs text-slate-500 mt-1">
                {variant.label} · Region: <span className="text-slate-700">{variant.region}</span> · {variant.deliveryType === 'instant' ? 'Instant delivery' : 'Manual fulfilment'}
              </p>

              <div className="flex items-center gap-4 mt-3.5">
                <div className="flex items-center h-8 rounded-lg border border-slate-200 bg-white">
                  <button
                    type="button"
                    className="h-full px-2.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                    onClick={() => updateQty(item.variantId, Math.max(0, item.quantity - 1))}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="px-2.5 text-xs font-bold text-slate-900 tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    className="h-full px-2.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                    onClick={() => updateQty(item.variantId, Math.min(10, item.quantity + 1))}
                    aria-label="Increase quantity"
                  >
                    <Plus size={13} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.variantId)}
                  className="text-xs text-red-600 hover:text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  aria-label={`Remove ${product.name}`}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <div className="text-lg font-bold text-slate-900 tabular-nums">
                {formatMoneySmart(variant.retailPriceMinor * item.quantity, variant.currency)}
              </div>
              {item.quantity > 1 && (
                <div className="text-[11px] text-slate-400 tabular-nums">
                  {formatMoneySmart(variant.retailPriceMinor, variant.currency)} each
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <aside className="lg:col-span-4 surface-card rounded-3xl p-6 lg:sticky lg:top-24">
        <h2 className="font-semibold text-slate-900 text-lg">Order summary</h2>
        <div className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal ({rows.reduce((s, r) => s + r.item.quantity, 0)} items)</span>
            <span className="text-slate-700 tabular-nums">{formatMoneySmart(subtotal, currency)}</span>
          </div>
          <div className="flex justify-between text-slate-600">
            <span>Platform fees</span>
            <span className="text-emerald-700 tabular-nums">{formatMoneySmart(0, currency)}</span>
          </div>
          <div className="border-t border-slate-200 pt-3.5 flex justify-between items-baseline">
            <span className="font-semibold text-slate-900">Total</span>
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{formatMoneySmart(subtotal, currency)}</span>
          </div>
        </div>

        <Link href="/checkout" className="btn-primary w-full mt-6 !py-3.5">
          Proceed to checkout <ArrowRight size={17} />
        </Link>
        <p className="text-[11px] text-slate-500 mt-4 flex items-start gap-1.5 leading-5">
          <ShieldCheck size={14} className="text-emerald-600 shrink-0 mt-0.5" />
          <span>Payments are processed by Chargily Pay. Digital keys are delivered after verified payment confirmation.</span>
        </p>
      </aside>
    </div>
  );
}