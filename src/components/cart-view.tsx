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
        <div className="mx-auto h-16 w-16 rounded-2xl bg-violet-500/15 border border-violet-400/25 grid place-items-center text-[#c4b5fd]">
          <ShoppingBag size={28} />
        </div>
        <h2 className="section-title text-3xl text-white mt-5">Your cart is empty</h2>
        <p className="text-[#94a3b8] mt-2 max-w-md mx-auto">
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
          <div className="rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] p-4 flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-amber-100 flex items-center gap-2">
              <AlertTriangle size={16} className="shrink-0 text-amber-300" />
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
            <Link href={`/product/${product.slug}`} className="relative h-24 w-20 rounded-xl overflow-hidden bg-[#121726] border border-white/[0.08] shrink-0">
              <Image src={product.image} alt={product.name} fill className="object-cover" sizes="80px" />
            </Link>

            <div className="flex-1 min-w-0">
              <Link href={`/product/${product.slug}`} className="font-semibold text-base text-white hover:text-[#c4b5fd] transition-colors line-clamp-1">
                {product.name}
              </Link>
              <p className="text-xs text-[#94a3b8] mt-1">
                {variant.label} · Region: <span className="text-[#cbd5e1]">{variant.region}</span> · {variant.deliveryType === 'instant' ? 'Instant delivery' : 'Manual fulfilment'}
              </p>

              <div className="flex items-center gap-4 mt-3.5">
                <div className="flex items-center h-8 rounded-lg border border-white/[0.1] bg-[#070910]">
                  <button
                    type="button"
                    className="h-full px-2.5 text-[#94a3b8] hover:text-white cursor-pointer"
                    onClick={() => updateQty(item.variantId, Math.max(0, item.quantity - 1))}
                    aria-label="Decrease quantity"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="px-2.5 text-xs font-bold text-white tabular-nums">{item.quantity}</span>
                  <button
                    type="button"
                    className="h-full px-2.5 text-[#94a3b8] hover:text-white cursor-pointer"
                    onClick={() => updateQty(item.variantId, Math.min(10, item.quantity + 1))}
                    aria-label="Increase quantity"
                  >
                    <Plus size={13} />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(item.variantId)}
                  className="text-xs text-red-300/90 hover:text-red-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  aria-label={`Remove ${product.name}`}
                >
                  <Trash2 size={14} /> Remove
                </button>
              </div>
            </div>

            <div className="sm:text-right shrink-0">
              <div className="text-lg font-bold text-white tabular-nums">
                {formatMoneySmart(variant.retailPriceMinor * item.quantity, variant.currency)}
              </div>
              {item.quantity > 1 && (
                <div className="text-[11px] text-[#64748b] tabular-nums">
                  {formatMoneySmart(variant.retailPriceMinor, variant.currency)} each
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <aside className="lg:col-span-4 surface-card rounded-3xl p-6 lg:sticky lg:top-24">
        <h2 className="font-semibold text-white text-lg">Order summary</h2>
        <div className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between text-[#94a3b8]">
            <span>Subtotal ({rows.reduce((s, r) => s + r.item.quantity, 0)} items)</span>
            <span className="text-[#cbd5e1] tabular-nums">{formatMoneySmart(subtotal, currency)}</span>
          </div>
          <div className="flex justify-between text-[#94a3b8]">
            <span>Platform fees</span>
            <span className="text-emerald-400 tabular-nums">{formatMoneySmart(0, currency)}</span>
          </div>
          <div className="border-t border-white/[0.08] pt-3.5 flex justify-between items-baseline">
            <span className="font-semibold text-white">Total</span>
            <span className="text-2xl font-bold text-white tabular-nums">{formatMoneySmart(subtotal, currency)}</span>
          </div>
        </div>

        <Link href="/checkout" className="btn-primary w-full mt-6 !py-3.5">
          Proceed to checkout <ArrowRight size={17} />
        </Link>
        <p className="text-[11px] text-[#64748b] mt-4 flex items-start gap-1.5 leading-5">
          <ShieldCheck size={14} className="text-emerald-400 shrink-0 mt-0.5" />
          <span>Payments are processed by Chargily Pay. Digital keys are delivered after verified payment confirmation.</span>
        </p>
      </aside>
    </div>
  );
}
