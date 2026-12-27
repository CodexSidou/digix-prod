'use client';

import { useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { resetPasswordSchema } from '@/lib/validation';

export default function ResetPasswordPage() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    const parsed = resetPasswordSchema.safeParse({ password });
    if (!parsed.success) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError(
          updateError.message.toLowerCase().includes('session')
            ? 'Your reset link is invalid or has expired. Request a new one from the Forgot password page.'
            : updateError.message
        );
        return;
      }
      setDone(true);
    } catch {
      setError('Could not reach the authentication service. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="container-shell py-16 max-w-md">
      <p className="text-[#059669] font-semibold text-sm tracking-wide uppercase">Account security</p>
      <h1 className="section-title text-4xl text-slate-900 mt-2 mb-6">Choose a new password</h1>

      {done ? (
        <div className="glass rounded-2xl p-6">
          <p className="text-emerald-700 font-medium">Your password has been updated.</p>
          <Link href="/account" className="btn-primary mt-5 w-full">Go to my account</Link>
        </div>
      ) : (
        <form onSubmit={submit} className="glass rounded-2xl p-6 space-y-4">
          <div>
            <label htmlFor="new-password" className="block text-sm text-slate-600 mb-1.5">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              maxLength={128}
              required
            />
          </div>
          <div>
            <label htmlFor="confirm-password" className="block text-sm text-slate-600 mb-1.5">Confirm password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              minLength={8}
              maxLength={128}
              required
            />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
            {busy ? 'Saving...' : 'Update password'}
          </button>
          <p className="text-xs text-slate-500 text-center">
            Link expired? <Link href="/forgot-password" className="text-[#059669] hover:text-slate-900">Request a new reset link</Link>
          </p>
        </form>
      )}
    </div>
  );
}
