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
      <div className="px-2 pb-4 border-b border-slate-200 mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 truncate">{name}</div>
          <div className="text-[11px] font-medium text-[#059669] capitalize">{role.replace('_', ' ')}</div>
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
                  ? 'bg-emerald-50 text-slate-900 border border-emerald-200'
                  : 'text-slate-500 border border-transparent hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon size={16} className={active ? 'text-emerald-700' : ''} />
              {l.label}
            </Link>
          );
        })}
      </nav>

      <div className="hidden lg:flex flex-col gap-2 mt-4 pt-4 border-t border-slate-200">
        <LanguageSwitcher />
        <button
          type="button"
          onClick={logout}
          className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
        >
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </aside>
  );
}
