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
      <div className="pointer-events-none absolute -inset-3 rounded-[2rem] bg-gradient-to-tr from-[#7c3aed]/20 via-transparent to-[#2563eb]/15 blur-2xl" />
      <div className="relative rounded-3xl bg-[#0d111c]/95 neon-border p-8 md:p-9">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7c3aed] to-[#2563eb] grid place-items-center font-display font-bold text-lg text-white ring-1 ring-white/20">
            D
          </div>
          <div className="leading-none">
            <div className="font-display font-bold text-lg tracking-[0.06em] text-white">DIGIX</div>
            <div className="text-[9px] font-semibold tracking-[0.22em] text-[#a78bfa] mt-0.5">PLAY. BUY. UNLOCK.</div>
          </div>
        </div>

        <h1 className="section-title text-3xl text-white">Create account</h1>
        <p className="text-sm text-[#94a3b8] mt-1.5">Join DIGIX to manage orders and your digital library.</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5">Display name</label>
            <input id="name" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} className="w-full" placeholder="Gamer tag" autoComplete="nickname" />
          </div>
          <div>
            <label htmlFor="email" className="block text-xs font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5">Email</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full" placeholder="you@example.com" />
          </div>
          <div>
            <label htmlFor="password" className="block text-xs font-semibold uppercase tracking-wider text-[#94a3b8] mb-1.5">Password (min. 8 characters)</label>
            <input id="password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full" placeholder="••••••••" />
          </div>
          {error && <p role="alert" className="rounded-xl border border-red-400/25 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>}
          {message && <p className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-200">{message}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full !py-3.5 disabled:opacity-60">
            <UserPlus size={16} /> {busy ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-[11px] text-[#64748b] mt-4 leading-5">
          By creating an account you agree to the Terms and Privacy Policy. Secured by Supabase Auth.
        </p>

        <div className="mt-5 pt-5 border-t border-white/[0.07] text-sm text-[#94a3b8] text-center">
          Already have an account?{' '}
          <Link href="/login" className="text-[#a78bfa] hover:text-white font-semibold">Sign in</Link>
        </div>
      </div>
    </div>
  );
}
