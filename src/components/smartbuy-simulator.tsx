'use client';

import { useState } from 'react';
import type { PurchaseDecision } from '@/types';
import { formatMoneySmart } from '@/lib/utils';

interface VariantOption {
  id: string;
  label: string;
  productName: string;
  region: string;
  currency: 'EUR' | 'USD' | 'DZD';
  retailMinor: number;
}

export function SmartBuySimulator({ variants }: { variants: VariantOption[] }) {
  const [variantId, setVariantId] = useState(variants[0]?.id ?? '');
  const [region, setRegion] = useState(variants[0]?.region ?? 'EU');
  const [decision, setDecision] = useState<PurchaseDecision | null>(null);
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    setDecision(null);
    setReason('');
    try {
      const res = await fetch('/api/admin/smartbuy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ variantId, region })
      });
      const data = (await res.json()) as { ok?: boolean; decision?: PurchaseDecision; error?: string };
      if (!data.ok || !data.decision) {
        setReason(data.error || 'Evaluation failed.');
      } else {
        setDecision(data.decision);
        setReason(data.decision.reason);
      }
    } catch {
      setReason('Network error.');
    } finally {
      setBusy(false);
    }
  }

  const selected = variants.find((v) => v.id === variantId);

  return (
    <div>
      <div className="grid sm:grid-cols-3 gap-3">
        <label className="text-sm text-[#C7D2E1] sm:col-span-2">
          Variant
          <select value={variantId} onChange={(e) => setVariantId(e.target.value)} className="mt-1 w-full">
            {variants.map((v) => (
              <option key={v.id} value={v.id}>{v.productName} — {v.label} ({formatMoneySmart(v.retailMinor, v.currency)})</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-[#C7D2E1]">
          Requested region
          <select value={region} onChange={(e) => setRegion(e.target.value)} className="mt-1 w-full">
            {['GLOBAL', 'EU', 'US', 'MENA', 'DZ'].map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
      </div>
      <button type="button" onClick={run} disabled={busy || !variantId} className="btn-primary mt-4 disabled:opacity-60">
        {busy ? 'Evaluating...' : 'Run SmartBuy evaluation'}
      </button>

      {selected && !decision && !reason && (
        <p className="text-xs text-[#94A3B8] mt-3">Retail price {formatMoneySmart(selected.retailMinor, selected.currency)}. Evaluates margin, reliability, region and speed.</p>
      )}

      {decision && (
        <div className="mt-5 space-y-3">
          <div className={`rounded-xl p-4 border text-sm ${decision.blocked ? 'border-amber-400/30 bg-amber-400/5 text-amber-100' : 'border-[#22C55E]/30 bg-[#22C55E]/5 text-[#BBF7D0]'}`}>
            {decision.reason}
          </div>
          {decision.selected && (
            <div className="rounded-xl border border-[#A78BFA]/25 bg-[#6D28D9]/10 p-4 text-sm">
              <div className="font-semibold text-white">Selected: {decision.selected.supplierName}</div>
              <div className="text-[#C7D2E1] mt-1">Cost {formatMoneySmart(decision.selected.costMinor, decision.selected.currency)} · net contribution {formatMoneySmart(decision.selected.netMinor, decision.selected.currency)} · score {decision.selected.score}</div>
            </div>
          )}
          {decision.ranked.length > 1 && (
            <div className="overflow-x-auto">
              <table>
                <thead><tr><th>Supplier</th><th>Cost</th><th>Net contribution</th><th>Score</th><th>Reason</th></tr></thead>
                <tbody>
                  {decision.ranked.map((r) => (
                    <tr key={r.id}>
                      <td className="text-white">{r.supplierName}</td>
                      <td>{formatMoneySmart(r.costMinor, r.currency)}</td>
                      <td>{formatMoneySmart(r.netMinor, r.currency)}</td>
                      <td>{r.score}</td>
                      <td className="text-xs text-[#94A3B8]">{r.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
      {!decision && reason && <p className="text-sm text-red-300 mt-4">{reason}</p>}
    </div>
  );
}
