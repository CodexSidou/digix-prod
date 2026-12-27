'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X, ShoppingCart, User, Search, Shield, ArrowUpRight } from 'lucide-react';
import { APP_NAME } from '@/lib/constants';
import { useCartCount } from '@/lib/cart-store';
import { useI18n } from '@/components/i18n-provider';
import { LanguageSwitcher } from '@/components/language-switcher';

export function SiteHeader({
  signedIn = false,
  isStaff = false
}: {
  signedIn?: boolean;
  isStaff?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const count = useCartCount();
  const { t } = useI18n();

  const navItems = [
    { href: '/store', label: t.nav.store },
    { href: '/categories/pc-games', label: t.nav.pcGames },
    { href: '/categories/steam-gift-cards', label: t.nav.steam },
    { href: '/categories/xbox', label: t.nav.xbox },
    { href: '/support', label: t.nav.support }
  ];

  const isActive = (href: string) => {
    if (href === '/store') return pathname === '/store';
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const accountHref = isStaff ? '/admin' : signedIn ? '/account' : '/login';
  const accountLabel = isStaff ? t.nav.admin : signedIn ? t.nav.account : t.nav.signIn;

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/85 backdrop-blur-xl supports-[backdrop-filter]:bg-white/75">
      <div className="container-shell h-[72px] flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 shrink-0 group" aria-label={t.nav.home}>
          <div className="relative h-9 w-9 rounded-xl bg-[#059669] grid place-items-center font-display font-bold text-lg text-white shadow-[0_4px_14px_rgba(5,150,105,0.3)] transition-transform duration-200 group-hover:scale-105">
            D
          </div>
          <div className="leading-none">
            <div className="font-display font-bold text-[22px] tracking-[0.06em] text-slate-900">{APP_NAME}</div>
            <div className="text-[9px] font-semibold tracking-[0.26em] text-[#059669] mt-0.5">{t.brand.tagline}</div>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1" aria-label="Main navigation">
          {navItems.map((i) => {
            const active = isActive(i.href);
            return (
              <Link
                key={i.href}
                href={i.href}
                className={`px-3.5 py-1.5 rounded-full text-sm font-medium transition-all ${
                  active
                    ? 'bg-white text-[#047857] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                }`}
              >
                {i.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <LanguageSwitcher />
          <Link
            href="/store"
            className="h-9 w-9 rounded-xl border border-slate-200 bg-white grid place-items-center text-slate-600 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 transition-colors"
            aria-label={t.nav.searchStore}
          >
            <Search size={16} />
          </Link>
          <Link
            href="/cart"
            className="relative h-9 w-9 rounded-xl border border-slate-200 bg-white grid place-items-center text-slate-600 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 transition-colors"
            aria-label={`${t.nav.cart} (${count})`}
          >
            <ShoppingCart size={16} />
            {count > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#059669] text-white text-[10px] font-bold grid place-items-center ring-2 ring-white">
                {count}
              </span>
            )}
          </Link>
          <Link
            href={accountHref}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-slate-900 hover:border-slate-300 hover:bg-slate-50 transition-colors"
          >
            {isStaff ? <Shield size={15} className="text-[#059669]" /> : <User size={15} />}
            <span className="hidden xl:inline">{accountLabel}</span>
          </Link>
          <Link href="/store" className="btn-primary !py-2 !px-4 !text-sm !rounded-xl ms-1">
            {t.nav.browseStore}
            <ArrowUpRight size={15} />
          </Link>
        </div>

        <div className="flex md:hidden items-center gap-2">
          <Link
            href="/cart"
            className="relative h-9 w-9 rounded-xl border border-slate-200 bg-white grid place-items-center text-slate-600"
            aria-label={`${t.nav.cart} (${count})`}
          >
            <ShoppingCart size={16} />
            {count > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#059669] text-white text-[10px] font-bold grid place-items-center ring-2 ring-white">
                {count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="h-9 w-9 rounded-xl border border-slate-200 bg-white grid place-items-center text-slate-600"
            onClick={() => setOpen((v) => !v)}
            aria-label={t.nav.menu}
            aria-expanded={open}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden border-t border-slate-200 bg-white">
          <div className="container-shell py-4 flex flex-col gap-2">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {navItems.map((i) => {
                const active = isActive(i.href);
                return (
                  <Link
                    key={i.href}
                    href={i.href}
                    onClick={() => setOpen(false)}
                    className={`px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      active ? 'bg-emerald-50 text-[#047857]' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                    }`}
                  >
                    {i.label}
                  </Link>
                );
              })}
            </nav>
            <div className="pt-3 mt-1 border-t border-slate-200 flex items-center justify-between gap-3">
              <LanguageSwitcher />
              <Link href="/store" onClick={() => setOpen(false)} className="btn-primary !py-2 !px-4 !text-sm flex-1">
                {t.nav.browseStore}
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link href="/cart" onClick={() => setOpen(false)} className="btn-secondary !py-2.5 !text-sm">
                {t.nav.cart} ({count})
              </Link>
              <Link href={accountHref} onClick={() => setOpen(false)} className="btn-secondary !py-2.5 !text-sm">
                {accountLabel}
              </Link>
              {signedIn && isStaff && (
                <Link href="/account" onClick={() => setOpen(false)} className="btn-secondary !py-2.5 !text-sm col-span-2">
                  {t.nav.dashboard}
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}