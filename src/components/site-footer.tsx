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
    <footer className="relative border-t border-white/[0.07] bg-[#05070d] mt-20">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#7c3aed]/50 to-transparent" />
      <div className="container-shell py-14 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-5">
          <Link href="/" className="inline-flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#7c3aed] via-[#4f46e5] to-[#2563eb] grid place-items-center font-display font-bold text-lg text-white ring-1 ring-white/20">
              D
            </div>
            <div>
              <div className="font-display font-bold text-2xl tracking-[0.06em] text-white leading-none">{APP_NAME}</div>
              <div className="text-[9px] font-semibold tracking-[0.26em] text-[#a78bfa] mt-1">{t.brand.tagline}</div>
            </div>
          </Link>
          <p className="text-[#94a3b8] text-sm mt-5 leading-6 max-w-sm">
            {t.footer.description}
          </p>
          <div className="flex flex-wrap gap-2 mt-5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[11px] font-medium text-[#cbd5e1]">
              <ShieldCheck size={13} className="text-[#10b981]" /> Chargily Pay
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[11px] font-medium text-[#cbd5e1]">
              <Lock size={13} className="text-[#a78bfa]" /> AES-256-GCM
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[11px] font-medium text-[#cbd5e1]">
              <Globe size={13} className="text-[#38bdf8]" /> CIB / Edahabia
            </span>
          </div>
        </div>

        <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
          {cols.map((c) => (
            <div key={c.title}>
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-white mb-4">{c.title}</h3>
              <ul className="space-y-2.5">
                {c.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-[#94a3b8] hover:text-white transition-colors">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/[0.06]">
        <div className="container-shell py-5 flex flex-col sm:flex-row gap-2 justify-between items-center text-xs text-[#64748b]">
          <p>© {new Date().getFullYear()} {APP_NAME}. {t.footer.rights}</p>
          <p>{t.footer.payments}</p>
        </div>
      </div>
    </footer>
  );
}
