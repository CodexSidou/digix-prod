'use client';

import { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Product } from '@/types';
import { useCart, clearCart } from '@/lib/cart-store';
import { findVariant } from '@/lib/catalog-client';
import { formatMoneySmart } from '@/lib/utils';
import { AlertTriangle, Lock, ShieldCheck, Globe, ShoppingBag, CreditCard } from 'lucide-react';

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `idem-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

export function CheckoutForm({
  products,
  signedInAs,
  paymentSetupHint
}: {
  products: Product[];
  signedInAs: string | null;
  paymentSetupHint: string | null;
}) {
  const items = useCart();
  const router = useRouter();
  const [region, setRegion] = useState('EU');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const idem = useRef<string>(newIdempotencyKey());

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
  const staleCount = items.length - rows.length;
  const subtotal = rows.reduce((s, r) => s + r.variant.retailPriceMinor * r.item.quantity, 0);
  const currency = rows[0]?.variant.currency ?? 'DZD';

  async function submit() {
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idempotencyKey: idem.current,
          region,
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity }))
        })
      });
      const data = (await res.json()) as {
        ok?: boolean;
        order?: { id: string };
        checkoutUrl?: string | null;
        error?: string;
        code?: string;
      };
      if (!res.ok || !data.ok || !data.order) {
        if (data.code === 'IDEMPOTENCY_KEY_USED' || res.status === 409) {
          idem.current = newIdempotencyKey();
        }
        setError(data.error || 'Could not place the order.');
        setBusy(false);
        return;
      }
      clearCart();
      if (data.checkoutUrl) {
        window.location.assign(data.checkoutUrl);
        return;
      }
      router.push(`/account/orders/${data.order.id}`);
    } catch {
      setError('Network error. Please try again.');
      setBusy(false);
    }
  }

  if (rows.length === 0) {
    return (
      <div className="surface-card rounded-3xl p-12 text-center max-w-xl mx-auto">
        <h2 className="section-title text-3xl text-slate-900">Nothing to check out</h2>
        <p className="text-slate-600 mt-2">Add a product to your cart first.</p>
        <Link href="/store" className="btn-primary mt-6">Browse store</Link>
      </div>
    );
  }

  const blocked = !signedInAs || Boolean(paymentSetupHint) || staleCount > 0;

  return (
    <div className="grid lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-8 space-y-5">
        <div className="surface-card rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <span className="h-8 w-8 rounded-xl bg-emerald-50 border border-emerald-200 grid place-items-center text-emerald-700">
              <Globe size={16} />
            </span>
            <h2 className="font-semibold text-slate-900 text-lg">1. Confirm your region</h2>
          </div>
          <p className="text-sm text-slate-600 mt-1">
            Digital products are region-specific. Choose the region that matches your platform account.
          </p>
          <select value={region} onChange={(e) => setRegion(e.target.value)} className="mt-4 w-full" aria-label="Your region">
            <option value="EU">Europe (EU)</option>
            <option value="US">United States (US)</option>
            <option value="GLOBAL">Global / Other</option>
            <option value="MENA">Middle East & North Africa (MENA)</option>
            <option value="DZ">Algeria (DZ)</option>
          </select>
        </div>

        <div className="surface-card rounded-3xl p-6">
          <div className="flex items-center gap-3 mb-3">
            <span className="h-8 w-8 rounded-xl bg-sky-50 border border-sky-200 grid place-items-center text-sky-700">
              <ShoppingBag size={16} />
            </span>
            <h2 className="font-semibold text-slate-900 text-lg">2. Order items</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {rows.map(({ item, product, variant }) => (
              <div key={item.variantId} className="py-3.5 flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium text-slate-900">{product.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{variant.label} · {variant.region} · qty {item.quantity}</div>
                </div>
                <div className="font-semibold text-slate-900 tabular-nums">{formatMoneySmart(variant.retailPriceMinor * item.quantity, variant.currency)}</div>
              </div>
            ))}
          </div>
          {staleCount > 0 && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 flex gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
              <span>
                {staleCount} item{staleCount === 1 ? ' is' : 's are'} no longer available. Remove unavailable items from your{' '}
                <Link href="/cart" className="underline">cart</Link> before paying.
              </span>
            </div>
          )}
        </div>

        <div className="surface-card rounded-3xl p-6 border-emerald-200">
          <div className="flex items-center gap-3 mb-2">
            <span className="h-8 w-8 rounded-xl bg-emerald-50 border border-emerald-200 grid place-items-center text-emerald-700">
              <CreditCard size={16} />
            </span>
            <h2 className="font-semibold text-slate-900 text-lg">3. Payment with Chargily Pay</h2>
          </div>
          <p className="text-sm text-slate-600 mt-1 leading-6">
            After placing the order you will be redirected to Chargily Pay&apos;s secure checkout to pay in Algerian dinars
            (DZD) with a CIB or Edahabia card. Your order is marked as paid only after Chargily Pay confirms the payment
            through a signed webhook.
          </p>
          {paymentSetupHint && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 flex gap-2">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-amber-600" />
              <span>{paymentSetupHint}</span>
            </div>
          )}
        </div>
      </div>

      <aside className="lg:col-span-4 surface-card rounded-3xl p-6 lg:sticky lg:top-24">
        <h2 className="font-semibold text-slate-900 text-lg">Summary</h2>
        <div className="mt-5 space-y-3 text-sm">
          <div className="flex justify-between text-slate-600"><span>Subtotal</span><span className="text-slate-700 tabular-nums">{formatMoneySmart(subtotal, currency)}</span></div>
          <div className="flex justify-between text-slate-600"><span>Fees</span><span className="text-emerald-700 tabular-nums">{formatMoneySmart(0, currency)}</span></div>
          <div className="border-t border-slate-200 pt-3.5 flex justify-between items-baseline">
            <span className="font-semibold text-slate-900">Total</span>
            <span className="text-2xl font-bold text-slate-900 tabular-nums">{formatMoneySmart(subtotal, currency)}</span>
          </div>
        </div>

        {signedInAs ? (
          <>
            <p className="text-xs text-slate-500 mt-5">Signed in as <span className="text-slate-900 font-medium">{signedInAs}</span></p>
            {error && <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
            <button type="button" onClick={submit} disabled={busy || blocked} className="btn-primary w-full mt-4 !py-3.5 disabled:opacity-60">
              <Lock size={16} /> {busy ? 'Redirecting to Chargily Pay...' : 'Pay with Chargily Pay'}
            </button>
            <p className="text-[11px] text-slate-500 mt-3.5 flex items-center gap-1.5 justify-center">
              <ShieldCheck size={13} className="text-emerald-600" /> Server-verified payment & idempotency protection
            </p>
          </>
        ) : (
          <>
            <p className="text-sm text-slate-700 mt-5">Please sign in to complete your order.</p>
            <Link href="/login?next=/checkout" className="btn-primary w-full mt-4 !py-3.5">Sign in</Link>
            <p className="text-xs text-slate-500 mt-3.5 text-center">
              New to DIGIX? <Link href="/register" className="text-[#059669] hover:text-[#047857]">Create an account</Link>
            </p>
          </>
        )}
      </aside>
    </div>
  );
}