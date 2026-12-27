import Link from 'next/link';
import { SearchX } from 'lucide-react';

export const metadata = { title: 'Page not found' };

export default function NotFound() {
  return (
    <div className="container-shell py-24">
      <div className="relative surface-card neon-border rounded-3xl p-10 md:p-16 text-center max-w-2xl mx-auto overflow-hidden">
        <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-96 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative">
          <div className="mx-auto h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 grid place-items-center text-emerald-700">
            <SearchX size={26} />
          </div>
          <div className="eyebrow justify-center mt-6">Error 404</div>
          <h1 className="section-title text-4xl md:text-5xl text-slate-900 mt-2">Page not found</h1>
          <p className="text-slate-500 mt-4 leading-7 max-w-md mx-auto">
            The page you are looking for does not exist or is no longer available. Check the link or head back to the store.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <Link href="/store" className="btn-primary">Browse store</Link>
            <Link href="/" className="btn-secondary">Back to home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
