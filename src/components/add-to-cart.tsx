'use client';

import { useMemo, useState } from 'react';
import type { Product } from '@/types';
import { formatMoneySmart } from '@/lib/utils';
import { addToCart } from '@/lib/cart-store';
import { ShoppingCart, Check, Minus, Plus, Zap, ShieldCheck } from 'lucide-react';

export function AddToCart({ product }: { product: Product }) {
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? '');
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const variant = useMemo(
    () => product.variants.find((v) => v.id === variantId) ?? product.variants[0],
    [product, variantId]
  );

  function onAdd() {
    if (!variant) return;
    addToCart({ productId: product.id, variantId: variant.id, quantity: qty });
    setAdded(true);
    setTimeout(() => setAdded(false), 1600);
  }

  if (!variant) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <label className="text-xs font-bold uppercase tracking-[0.1em] text-[#94a3b8]">
          Select edition / region
        </label>
        <span className="text-xs text-[#64748b]">{product.variants.length} option{product.variants.length === 1 ? '' : 's'}</span>
      </div>

      <div className="grid gap-2.5" role="radiogroup" aria-label="Product variants">
        {product.variants.map((v) => {
          const active = variantId === v.id;
          const inStock = v.stockCount > 0;
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setVariantId(v.id)}
              className={`flex items-center justify-between gap-4 rounded-2xl px-4 py-3.5 border text-left transition-all cursor-pointer ${
                active
                  ? 'border-[#8b5cf6] bg-[#7c3aed]/15 shadow-[0_0_0_1px_rgba(139,92,246,0.3)]'
                  : 'border-white/[0.08] bg-[#070910]/60 hover:border-white/20 hover:bg-white/[0.03]'
              }`}
            >
              <div className="flex items-start gap-3">
                <span className={`mt-1 h-4 w-4 rounded-full border-2 grid place-items-center shrink-0 transition-colors ${active ? 'border-[#a78bfa]' : 'border-white/25'}`}>
                  {active && <span className="h-2 w-2 rounded-full bg-[#a78bfa]" />}
                </span>
                <div>
                  <div className="text-sm font-semibold text-white">{v.label}</div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#94a3b8] mt-1">
                    <span>Region: <strong className="text-[#cbd5e1]">{v.region}</strong></span>
                    <span>•</span>
                    <span className={v.deliveryType === 'instant' ? 'text-cyan-300 inline-flex items-center gap-1' : ''}>
                      {v.deliveryType === 'instant' && <Zap size={11} className="fill-cyan-300" />}
                      {v.deliveryType === 'instant' ? 'Instant' : 'Manual'}
                    </span>
                    <span>•</span>
                    <span className={inStock ? 'text-emerald-400' : 'text-red-400'}>
                      {inStock ? `${v.stockCount} in stock` : 'Out of stock'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="font-bold text-white tabular-nums">{formatMoneySmart(v.retailPriceMinor, v.currency)}</div>
                {v.compareAtMinor && (
                  <div className="text-xs text-[#64748b] line-through tabular-nums">{formatMoneySmart(v.compareAtMinor, v.currency)}</div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <div className="flex items-center h-12 rounded-xl border border-white/[0.1] bg-[#070910]">
          <button
            type="button"
            className="h-full px-3.5 text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
          >
            <Minus size={15} />
          </button>
          <span className="px-2 min-w-9 text-center text-sm font-bold text-white tabular-nums">{qty}</span>
          <button
            type="button"
            className="h-full px-3.5 text-[#94a3b8] hover:text-white transition-colors cursor-pointer"
            onClick={() => setQty((q) => Math.min(10, q + 1))}
            aria-label="Increase quantity"
          >
            <Plus size={15} />
          </button>
        </div>

        <button
          type="button"
          onClick={onAdd}
          disabled={variant.stockCount < 1}
          className="btn-primary h-12 flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {added ? (
            <>
              <Check size={18} /> Added to cart
            </>
          ) : (
            <>
              <ShoppingCart size={18} /> Add to cart — {formatMoneySmart(variant.retailPriceMinor * qty, variant.currency)}
            </>
          )}
        </button>
      </div>

      <p className="text-[11px] text-[#64748b] mt-3.5 flex items-center gap-1.5">
        <ShieldCheck size={13} className="text-emerald-400 shrink-0" />
        By purchasing you confirm the selected region/platform matches your account.
      </p>
    </div>
  );
}
