'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';

function safeNext(next: string | undefined): string {
  if (next && next.startsWith('/') && !next.startsWith('//')) return next;
  return '';
}

export function LoginForm({
  next,
  expired
}: {
  next?: string;
  expired?: boolean;
}) {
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
      const destination = safeNext(next) || (data.role === 'customer' ? '/account' : '/admin');
      router.push(destination);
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

        <h1 className="section-title text-3xl text-slate-900">Welcome back</h1>
        <p className="text-sm text-slate-600 mt-1.5">Sign in to access your orders and digital library.</p>

        {expired && (
          <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            That sign-in or reset link is invalid or has expired. Please request a new one.
          </p>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full" placeholder="you@example.com" />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">Password</label>
              <Link href="/forgot-password" className="text-xs text-[#059669] hover:text-[#047857] transition-colors">Forgot password?</Link>
            </div>
            <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full" placeholder="••••••••" />
          </div>
          {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full !py-3.5 disabled:opacity-60">
            <Lock size={16} /> {busy ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200 text-sm text-slate-600 text-center">
          New to DIGIX?{' '}
          <Link href={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="text-[#059669] hover:text-[#047857] font-semibold">
            Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}