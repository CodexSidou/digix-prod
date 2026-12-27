'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserPlus } from 'lucide-react';

export function RegisterForm({ next }: { next?: string }) {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password })
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; requiresEmailConfirmation?: boolean; message?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || 'Registration failed.');
        setBusy(false);
        return;
      }
      if (data.requiresEmailConfirmation) {
        setMessage(data.message || 'Check your email to confirm your account.');
        setBusy(false);
        return;
      }
      router.push(next && next.startsWith('/') && !next.startsWith('//') ? next : '/account');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
      setBusy(false);
    }
  }

  return (
    <div className="relative">
      <div className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-emerald-500/15 via-transparent to-sky-500/10 blur-2xl" />
      <div className="relative rounded-3xl bg-white neon-border p-8 md:p-9">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-9 w-9 rounded-xl bg-[#059669] grid place-items-center font-display font-bold text-lg text-white">
            D
          </div>
          <div className="leading-none">
            <div className="font-display font-bold text-lg tracking-[0.06em] text-slate-900">DIGIX</div>
            <div className="text-[9px] font-semibold tracking-[0.22em] text-[#059669] mt-0.5">PLAY. BUY. UNLOCK.</div>
          </div>
        </div>

        <h1 className="section-title text-3xl text-slate-900">Create account</h1>
        <p className="text-sm text-slate-600 mt-1.5">Join DIGIX to manage orders and your digital library.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Display name</label>
            <input id="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="w-full" placeholder="Gamer tag" autoComplete="nickname" />
          </div>
          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full" placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Password (min. 8 characters)</label>
            <input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full" placeholder="••••••••" />
          </div>
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          {message && <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full !py-3.5 disabled:opacity-60">
            <UserPlus size={16} /> {busy ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-[11px] text-slate-500 mt-4 leading-5">
          By creating an account you agree to the Terms and Privacy Policy. Secured by Supabase Auth.
        </p>

        <div className="mt-5 pt-5 border-t border-slate-200 text-sm text-slate-600 text-center">
          Already have an account?{' '}
          <Link href="/login" className="text-[#059669] hover:text-[#047857] font-semibold">Sign in</Link>
        </div>
      </div>
    </div>
  );
}