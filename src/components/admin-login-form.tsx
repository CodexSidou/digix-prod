'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield } from 'lucide-react';

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; role?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Sign in failed.');
        setBusy(false);
        return;
      }
      if (data.role === 'customer') {
        setError('This account does not have admin access.');
        setBusy(false);
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="glass rounded-3xl p-8">
      <div className="h-11 w-11 rounded-xl bg-emerald-50 border border-emerald-200 grid place-items-center text-emerald-700 mb-4"><Shield size={20} /></div>
      <h1 className="section-title text-3xl text-slate-900">Admin sign in</h1>
      <p className="text-sm text-slate-500 mt-2">Restricted area. Actions are audited.</p>
      <form onSubmit={submit} className="mt-6 space-y-4">
        <div>
          <label htmlFor="admin-email" className="block text-sm text-slate-600 mb-1">Admin email</label>
          <input id="admin-email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full" placeholder="you@yourdomain.com" />
        </div>
        <div>
          <label htmlFor="admin-password" className="block text-sm text-slate-600 mb-1">Password</label>
          <input id="admin-password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full" />
        </div>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">{busy ? 'Signing in...' : 'Sign in to admin'}</button>
      </form>
      <p className="mt-6 text-xs text-slate-500 leading-6">
        Sign in with a Supabase Auth account whose DIGIX profile role is <span className="text-[#059669]">manager</span> or <span className="text-[#059669]">super_admin</span>. Customer accounts cannot access the admin panel.
      </p>
    </div>
  );
}
