'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function signOut() {
    setBusy(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      router.push('/');
      router.refresh();
    }
  }
  return (
    <button type="button" onClick={signOut} disabled={busy} className={className ?? 'btn-secondary'}>
      {busy ? 'Signing out...' : 'Sign out'}
    </button>
  );
}
