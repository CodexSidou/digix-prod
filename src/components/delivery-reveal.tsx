'use client';

import { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { formatDateTime } from '@/lib/utils';

export function DeliveryReveal({
  orderId,
  maskedPreview,
  revealsLeft,
  deliveredAt
}: {
  orderId: string;
  maskedPreview: string;
  revealsLeft: number;
  deliveredAt: string;
}) {
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');
  const [hidden, setHidden] = useState(true);
  const [busy, setBusy] = useState(false);

  async function reveal() {
    setError('');
    setBusy(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/delivery`, { method: 'POST' });
      const data = (await res.json()) as { ok?: boolean; secret?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not reveal the key.');
        return;
      }
      setSecret(data.secret || '');
      setHidden(false);
    } catch {
      setError('Network error while revealing the key.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="glass rounded-2xl p-6 border border-emerald-200">
      <div className="flex items-center gap-2 text-[#059669]">
        <ShieldCheck size={18} />
        <h2 className="font-semibold text-slate-900">Secure digital delivery</h2>
      </div>
      <p className="text-xs text-slate-500 mt-2">Encrypted at rest. Reveals are restricted to you and audited. Delivered {formatDateTime(deliveredAt)}.</p>

      <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 font-mono text-sm text-slate-900 break-all">
        {secret ? (hidden ? maskedPreview : secret) : maskedPreview}
      </div>

      {error && <p role="alert" className="text-sm text-red-600 mt-3">{error}</p>}

      {secret ? (
        <button type="button" className="btn-secondary mt-4" onClick={() => setHidden((h) => !h)}>
          {hidden ? <><Eye size={16} /> Show key</> : <><EyeOff size={16} /> Hide key</>}
        </button>
      ) : (
        <button type="button" className="btn-primary mt-4" onClick={reveal} disabled={busy || revealsLeft <= 0}>
          <Eye size={16} /> {busy ? 'Revealing...' : revealsLeft <= 0 ? 'Reveal limit reached' : `Reveal key (${revealsLeft} left)`}
        </button>
      )}
      <p className="text-[11px] text-slate-400 mt-3">Never share your key. Each reveal is recorded on your order.</p>
    </div>
  );
}