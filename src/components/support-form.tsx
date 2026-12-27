'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LifeBuoy } from 'lucide-react';

export function SupportForm({
  orders,
  defaultReference = ''
}: {
  orders: Array<{ id: string; reference: string }>;
  defaultReference?: string;
}) {
  const router = useRouter();
  const [subject, setSubject] = useState('');
  const [orderReference, setOrderReference] = useState(defaultReference);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const res = await fetch('/api/account/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          orderReference: orderReference.trim(),
          message
        })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not send your message.');
        return;
      }
      setSubject('');
      setOrderReference('');
      setMessage('');
      setSuccess('Your support ticket was created. Our team will reply using your account email.');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="glass rounded-2xl p-6 space-y-4">
      <div className="flex items-center gap-2">
        <LifeBuoy className="text-[#059669]" size={18} />
        <h2 className="font-semibold text-slate-900 text-lg">Open a support ticket</h2>
      </div>

      <div>
        <label htmlFor="support-subject" className="block text-sm text-slate-600 mb-1.5">Subject</label>
        <input
          id="support-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          minLength={3}
          maxLength={120}
          required
          placeholder="e.g. Key not received yet"
        />
      </div>

      <div>
        <label htmlFor="support-order" className="block text-sm text-slate-600 mb-1.5">Order reference (optional)</label>
        <input
          id="support-order"
          value={orderReference}
          onChange={(e) => setOrderReference(e.target.value)}
          list="support-order-refs"
          maxLength={40}
          placeholder="DGX-..."
        />
        <datalist id="support-order-refs">
          {orders.map((o) => <option key={o.id} value={o.reference} />)}
        </datalist>
      </div>

      <div>
        <label htmlFor="support-message" className="block text-sm text-slate-600 mb-1.5">Message</label>
        <textarea
          id="support-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          minLength={10}
          maxLength={4000}
          rows={5}
          required
          placeholder="Describe your issue. If a top-up needs your player ID or Riot ID, include it here."
        />
      </div>

      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      {success && <p role="status" className="text-sm text-emerald-700">{success}</p>}

      <button type="submit" disabled={busy} className="btn-primary disabled:opacity-60">
        {busy ? 'Sending...' : 'Send to support'}
      </button>
    </form>
  );
}
