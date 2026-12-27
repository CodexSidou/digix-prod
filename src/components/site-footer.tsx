'use client';

import Link from 'next/link';
import { ShieldCheck, Lock, Globe } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { useI18n } from '@/components/i18n-provider';

export function SiteFooter() {
  const { t } = useI18n();
  const cols = [
    {
      title: APP_NAME,
      links: [
        { href: '/store', label: t.nav.store },
        { href: '/categories/pc-games', label: t.nav.pcGames },
        { href: '/categories/steam-gift-cards', label: t.home.steamCards },
        { href: '/support', label: t.nav.support }
      ]
    },
    {
      title: t.footer.account,
      links: [
        { href: '/login', label: t.nav.signIn },
        { href: '/register', label: t.footer.createAccount },
        { href: '/account/orders', label: t.footer.orders },
        { href: '/account/library', label: t.footer.library }
      ]
    },
    {
      title: t.footer.legal,
      links: [
        { href: '/terms', label: t.footer.terms },
        { href: '/privacy', label: t.footer.privacy },
        { href: '/refund-policy', label: t.footer.refund },
        { href: '/contact', label: t.footer.contact }
      ]
    }
  ];

  return (
    <footer className="relative border-t border-slate-200 bg-white mt-20">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#059669]/50 to-transparent" />
      <div className="container-shell py-14 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#059669] grid place-items-center font-display font-bold text-lg text-white">
              D
            </div>
            <div>
              <div className="font-display font-bold text-2xl tracking-[0.06em] text-slate-900 leading-none">{APP_NAME}</div>
              <div className="text-[9px] font-semibold tracking-[0.26em] text-[#059669] mt-1">{t.brand.tagline}</div>
            </div>
          </Link>
          <p className="text-slate-600 text-sm mt-5 leading-6 max-w-sm">
            {t.footer.description}
          </p>
          <div className="flex flex-wrap gap-2 mt-5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700">
              <ShieldCheck size={13} className="text-[#059669]" /> Chargily Pay
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700">
              <Lock size={13} className="text-[#059669]" /> AES-256-GCM
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-medium text-slate-700">
              <Globe size={13} className="text-[#0891b2]" /> CIB / Edahabia
            </span>
          </div>
        </div>

        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
          {cols.map((c) => (
            <div key={c.title}>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-slate-900 mb-4">{c.title}</h3>
              <ul className="space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-slate-600 hover:text-[#059669] transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-slate-200">
        <div className="container-shell py-5 flex flex-col sm:flex-row gap-2 justify-between items-center text-xs text-slate-500">
          <p>© {new Date().getFullYear()} {APP_NAME}. {t.footer.rights}</p>
          <p>{t.footer.payments}</p>
        </div>
      </div>
    </footer>
  );
}