'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Could not send the reset email.');
      } else {
        setMsg(data.message || 'If an account exists for that email, a reset link has been sent.');
      }
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-shell py-16 max-w-md">
      <div className="glass rounded-3xl p-8">
        <h1 className="section-title text-3xl text-slate-900">Reset your password</h1>
        <p className="text-sm text-slate-600 mt-3 leading-6">
          Enter your account email and we&apos;ll send a password reset link.
        </p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm text-slate-600 mb-1">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full" placeholder="you@example.com" />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {msg && <p className="text-sm text-emerald-700">{msg}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60"><Mail size={16} /> {busy ? 'Sending...' : 'Send reset link'}</button>
        </form>
        <Link href="/login" className="btn-secondary w-full mt-4">Back to sign in</Link>
      </div>
    </div>
  );
}
