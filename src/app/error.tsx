'use client';

import Link from 'next/link';
import { AlertTriangle } from 'lucide-react';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-shell py-24">
      <div className="relative surface-card neon-border rounded-3xl p-10 md:p-16 text-center max-w-2xl mx-auto overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-96 rounded-full bg-red-500/15 blur-3xl" />
        <div className="relative">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-red-500/15 border border-red-400/30 grid place-items-center text-red-300">
            <AlertTriangle size={26} />
          </div>
          <p className="text-red-300 font-bold text-xs tracking-[0.14em] uppercase mt-6">Something went wrong</p>
          <h1 className="section-title text-4xl md:text-5xl text-white mt-2">We hit an unexpected error</h1>
          <p className="text-[#94a3b8] mt-4 leading-7 max-w-md mx-auto">
            The page could not be rendered. Please try again. If the problem continues, contact support.
          </p>
          {error.digest && <p className="text-xs text-[#64748b] mt-3 font-mono">Reference: {error.digest}</p>}
          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <button type="button" onClick={reset} className="btn-primary">Try again</button>
            <Link href="/" className="btn-secondary">Back to home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
