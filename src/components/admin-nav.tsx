'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Package, ShoppingCart, Truck, Users, Tags, ReceiptText,
  ScrollText, Settings, LogOut
} from 'lucide-react';
import { ADMIN_LINKS } from '@/lib/admin-links';
import { LanguageSwitcher } from '@/components/language-switcher';

const ICONS: Record<string, typeof LayoutDashboard> = {
  '/admin': LayoutDashboard,
  '/admin/orders': ShoppingCart,
  '/admin/products': Package,
  '/admin/suppliers': Truck,
  '/admin/pricing': Tags,
  '/admin/customers': Users,
  '/admin/transactions': ReceiptText,
  '/admin/audit': ScrollText,
  '/admin/settings': Settings
};

export function AdminNav({ name, role, allowed }: { name: string; role: string; allowed: string[] }) {
  const pathname = usePathname();
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    window.location.href = '/admin/login';
  }
  const links = ADMIN_LINKS.filter((l) => allowed.includes(l.href));
  return (
    <aside className="surface-card rounded-3xl p-4 h-fit lg:sticky lg:top-24">
      <div className="px-2 pb-4 border-b border-white/[0.07] mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white truncate">{name}</div>
          <div className="text-[11px] font-medium text-[#a78bfa] capitalize">{role.replace('_', ' ')}</div>
        </div>
        <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" title="Online" />
      </div>

      <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0" aria-label="Admin navigation">
        {links.map((l) => {
          const Icon = ICONS[l.href] ?? LayoutDashboard;
          const active = pathname === l.href || (l.href !== '/admin' && pathname.startsWith(l.href));
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition-all ${
                active
                  ? 'bg-[#7c3aed]/25 text-white border border-[#8b5cf6]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                  : 'text-[#94a3b8] border border-transparent hover:bg-white/[0.04] hover:text-white'
              }`}
            >
              <Icon size={16} className={active ? 'text-[#c4b5fd]' : ''} />
              {l.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden lg:flex flex-col gap-2 mt-4 pt-4 border-t border-white/[0.07]">
        <LanguageSwitcher />
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </aside>
  );
}
