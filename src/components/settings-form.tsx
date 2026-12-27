'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AutomationSettings } from '@/lib/order-service';
import { formatMoneySmart } from '@/lib/utils';

export function SettingsForm({ initial }: { initial: AutomationSettings }) {
  const router = useRouter();
  const [s, setS] = useState(initial);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg('');
    setError('');
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          autoPurchaseEnabled: s.autoPurchaseEnabled,
          emergencyStop: s.emergencyStop,
          minProfitMarginPercent: s.minProfitMarginPercent,
          maxOrderAmountMinor: s.maxOrderAmountMinor,
          dailyPurchasingLimitMinor: s.dailyPurchasingLimitMinor
        })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (data.ok) {
        setMsg('Settings saved.');
        router.refresh();
      } else {
        setError(data.error || 'Save failed.');
      }
    } catch {
      setError('Network error.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="space-y-5">
      {s.emergencyStop && (
        <div className="rounded-xl border border-red-400/40 bg-red-500/10 p-4 text-sm text-red-200">
          EMERGENCY STOP IS ACTIVE — paid orders will be held for manual review instead of automatic fulfillment.
        </div>
      )}
      <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 p-4">
        <div>
          <div className="font-medium text-white">Automatic purchasing</div>
          <div className="text-xs text-[#94A3B8] mt-1">Disabled by default. Even when enabled, automatic purchasing only works when a supplier adapter with live credentials is configured. Manual fulfillment remains the active path in this deployment.</div>
        </div>
        <input type="checkbox" checked={s.autoPurchaseEnabled} onChange={(e) => setS({ ...s, autoPurchaseEnabled: e.target.checked })} aria-label="Automatic purchasing" className="h-5 w-5" />
      </div>
      <div className="flex items-center justify-between gap-4 rounded-xl border border-red-400/25 p-4">
        <div>
          <div className="font-medium text-red-200">Emergency stop</div>
          <div className="text-xs text-[#94A3B8] mt-1">Immediately holds all new fulfillment for manual review.</div>
        </div>
        <input type="checkbox" checked={s.emergencyStop} onChange={(e) => setS({ ...s, emergencyStop: e.target.checked })} aria-label="Emergency stop" className="h-5 w-5" />
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <label className="text-sm text-[#C7D2E1]">
          Minimum margin (%)
          <input type="number" min={0} max={90} step={0.5} value={s.minProfitMarginPercent} onChange={(e) => setS({ ...s, minProfitMarginPercent: Number(e.target.value) })} className="mt-1 w-full" />
        </label>
        <label className="text-sm text-[#C7D2E1]">
          Max order amount (minor units)
          <input type="number" min={100} step={100} value={s.maxOrderAmountMinor} onChange={(e) => setS({ ...s, maxOrderAmountMinor: Number(e.target.value) })} className="mt-1 w-full" />
          <span className="block text-[11px] text-[#7f8ea3] mt-1">{formatMoneySmart(s.maxOrderAmountMinor, s.defaultCurrency)}</span>
        </label>
        <label className="text-sm text-[#C7D2E1]">
          Daily purchasing limit (minor units)
          <input type="number" min={100} step={1000} value={s.dailyPurchasingLimitMinor} onChange={(e) => setS({ ...s, dailyPurchasingLimitMinor: Number(e.target.value) })} className="mt-1 w-full" />
          <span className="block text-[11px] text-[#7f8ea3] mt-1">{formatMoneySmart(s.dailyPurchasingLimitMinor, s.defaultCurrency)}</span>
        </label>
      </div>
      {msg && <p className="text-sm text-[#86EFAC]">{msg}</p>}
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">{busy ? 'Saving...' : 'Save settings'}</button>
    </form>
  );
}
