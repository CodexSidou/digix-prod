'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { OrderStatus, PaymentStatus } from '@/types';

const REFUND_REQUESTABLE: OrderStatus[] = [
  'PAID',
  'FULFILLED',
  'DELIVERED',
  'FULFILLMENT_PENDING',
  'PURCHASE_FAILED',
  'MANUAL_REVIEW'
];
const MANUALLY_FULFILLABLE: OrderStatus[] = [
  'PAID',
  'SUPPLIER_CHECK',
  'PURCHASING',
  'PURCHASE_FAILED',
  'FULFILLMENT_PENDING',
  'MANUAL_REVIEW'
];

export function AdminOrderActions({
  orderId,
  status,
  paymentStatus,
  hasDelivery
}: {
  orderId: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  hasDelivery: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [showFulfill, setShowFulfill] = useState(false);
  const [secret, setSecret] = useState('');
  const [supplierRef, setSupplierRef] = useState('');

  async function act(action: 'request' | 'approve' | 'reconcile') {
    setBusy(action);
    setMsg('');
    setError('');
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/refund`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; status?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Action failed.');
      } else if (action === 'reconcile') {
        setMsg('Reconciliation complete. Order status refreshed.');
        router.refresh();
      } else if (action === 'request') {
        setMsg('Refund request recorded. The order is now pending refund approval.');
        router.refresh();
      } else {
        setMsg('Refund approved in the ledger. Return the funds from your Chargily Pay dashboard.');
        router.refresh();
      }
    } catch {
      setError('Network error.');
    } finally {
      setBusy('');
    }
  }

  async function fulfill(e: React.FormEvent) {
    e.preventDefault();
    if (secret.trim().length < 4) {
      setError('Enter the delivered key (at least 4 characters).');
      return;
    }
    setBusy('fulfill');
    setMsg('');
    setError('');
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/fulfill`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          secret,
          ...(supplierRef.trim() ? { supplierReference: supplierRef.trim() } : {})
        })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Fulfillment failed.');
      } else {
        setMsg('Fulfillment recorded. The key is encrypted and ready for the customer.');
        setSecret('');
        setSupplierRef('');
        setShowFulfill(false);
        router.refresh();
      }
    } catch {
      setError('Network error.');
    } finally {
      setBusy('');
    }
  }

  const canReconcile = paymentStatus === 'pending' || paymentStatus === 'processing';
  const canRequestRefund = paymentStatus === 'succeeded' && REFUND_REQUESTABLE.includes(status);
  const canApproveRefund = status === 'REFUND_PENDING';
  const canFulfill = paymentStatus === 'succeeded' && !hasDelivery && MANUALLY_FULFILLABLE.includes(status);

  return (
    <div className="min-w-[220px] max-w-xs space-y-2">
      <div className="flex flex-wrap gap-2 items-center">
        {canReconcile && (
          <button className="btn-secondary !py-1.5 !px-3 !text-xs" disabled={busy !== ''} onClick={() => act('reconcile')}>
            {busy === 'reconcile' ? 'Checking...' : 'Reconcile payment'}
          </button>
        )}
        {canRequestRefund && (
          <button className="btn-secondary !py-1.5 !px-3 !text-xs" disabled={busy !== ''} onClick={() => act('request')}>
            {busy === 'request' ? 'Working...' : 'Request refund'}
          </button>
        )}
        {canApproveRefund && (
          <button className="btn-primary !py-1.5 !px-3 !text-xs" disabled={busy !== ''} onClick={() => act('approve')}>
            {busy === 'approve' ? 'Working...' : 'Approve refund'}
          </button>
        )}
        {canFulfill && (
          <button
            type="button"
            className="btn-secondary !py-1.5 !px-3 !text-xs"
            disabled={busy !== ''}
            onClick={() => setShowFulfill((v) => !v)}
          >
            {showFulfill ? 'Close' : 'Fulfill manually'}
          </button>
        )}
      </div>

      {showFulfill && canFulfill && (
        <form onSubmit={fulfill} className="space-y-2 rounded-xl border border-white/10 bg-white/[0.02] p-3">
          <p className="text-[11px] text-[#94A3B8] leading-5">
            Buy the item from the selected supplier first, then record the delivered key here. It is encrypted at rest; the customer can reveal it up to 3 times.
          </p>
          <div>
            <label htmlFor={`secret-${orderId}`} className="block text-[11px] text-[#C7D2E1] mb-1">Delivered key or code</label>
            <textarea
              id={`secret-${orderId}`}
              required
              rows={3}
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              className="w-full text-xs"
              placeholder="XXXX-XXXX-XXXX-XXXX"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <div>
            <label htmlFor={`supplier-ref-${orderId}`} className="block text-[11px] text-[#C7D2E1] mb-1">Supplier reference (optional)</label>
            <input
              id={`supplier-ref-${orderId}`}
              type="text"
              value={supplierRef}
              onChange={(e) => setSupplierRef(e.target.value)}
              className="w-full text-xs"
              placeholder="Order/invoice id from the supplier"
              autoComplete="off"
            />
          </div>
          <button type="submit" disabled={busy !== ''} className="btn-primary !py-1.5 !px-3 !text-xs disabled:opacity-60">
            {busy === 'fulfill' ? 'Recording...' : 'Record fulfillment'}
          </button>
        </form>
      )}

      {msg && <p className="text-xs text-[#86EFAC] leading-5">{msg}</p>}
      {error && <p role="alert" className="text-xs text-red-300 leading-5">{error}</p>}
    </div>
  );
}
