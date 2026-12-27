import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getOrdersForUser } from '@/lib/order-service';
import { Package, Library, LifeBuoy, User, ShieldCheck, ArrowRight } from 'lucide-react';
import { SignOutButton } from '@/components/sign-out-button';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Account dashboard' };

export default async function AccountPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/account');

  const orders = await getOrdersForUser(session.uid);
  const delivered = orders.filter((o) => o.status === 'DELIVERED').length;
  const pending = orders.filter((o) =>
    ['PENDING', 'PAID', 'PAYMENT_PROCESSING', 'SUPPLIER_CHECK', 'PURCHASING', 'FULFILLMENT_PENDING', 'MANUAL_REVIEW'].includes(
      o.status
    )
  ).length;

  const cards = [
    { href: '/account/orders', icon: Package, title: 'Orders', desc: `${orders.length} total · ${delivered} delivered · ${pending} in progress`, accent: 'bg-violet-500/15 border-violet-400/25 text-[#c4b5fd]' },
    { href: '/account/library', icon: Library, title: 'Digital library', desc: 'Access your delivered game keys and codes', accent: 'bg-sky-500/15 border-sky-400/25 text-sky-300' },
    { href: '/account/support', icon: LifeBuoy, title: 'Support', desc: 'Open a ticket or get help with an order', accent: 'bg-emerald-500/15 border-emerald-400/25 text-emerald-300' }
  ];

  return (
    <div className="container-shell py-10 md:py-12">
      <div className="rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#101526] via-[#0d111c] to-[#090d18] p-7 md:p-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <div className="eyebrow">Customer dashboard</div>
          <h1 className="section-title text-4xl md:text-5xl text-white mt-2">Welcome, {session.name}</h1>
          <p className="text-[#94a3b8] mt-1.5 text-sm">{session.email}</p>
        </div>
        <SignOutButton />
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.map((c) => (
          <Link key={c.href} href={c.href} className="group surface-card rounded-2xl p-6 card-hover flex flex-col">
            <div className={`h-11 w-11 rounded-xl border grid place-items-center mb-5 ${c.accent}`}>
              <c.icon size={20} />
            </div>
            <h2 className="font-semibold text-white text-lg flex items-center justify-between">
              {c.title}
              <ArrowRight size={16} className="text-[#64748b] group-hover:text-white group-hover:translate-x-0.5 transition-all" />
            </h2>
            <p className="text-sm text-[#94a3b8] mt-1.5 leading-5">{c.desc}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 surface-card rounded-3xl p-6 md:p-7">
        <div className="flex items-center gap-3 pb-4 border-b border-white/[0.07]">
          <span className="h-9 w-9 rounded-xl bg-white/[0.05] border border-white/[0.08] grid place-items-center text-[#a78bfa]">
            <User size={18} />
          </span>
          <h2 className="font-semibold text-white text-lg">Profile & account security</h2>
        </div>
        <dl className="mt-5 grid sm:grid-cols-2 gap-5 text-sm">
          <div><dt className="text-xs uppercase tracking-wider text-[#64748b] font-semibold">Display name</dt><dd className="text-white font-medium mt-1">{session.name}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-[#64748b] font-semibold">Email</dt><dd className="text-white font-medium mt-1">{session.email}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-[#64748b] font-semibold">Role</dt><dd className="text-white font-medium mt-1 capitalize">{session.role.replace('_', ' ')}</dd></div>
          <div><dt className="text-xs uppercase tracking-wider text-[#64748b] font-semibold">Session security</dt><dd className="text-white font-medium mt-1 flex items-center gap-1.5"><ShieldCheck size={15} className="text-emerald-400" /> Supabase Auth (HTTP-only cookies)</dd></div>
        </dl>
        <p className="text-xs text-[#64748b] mt-5 pt-4 border-t border-white/[0.06]">
          Need to change your password? Use{' '}
          <Link href="/forgot-password" className="text-[#a78bfa] hover:text-white font-medium">Forgot password</Link>{' '}
          to receive a reset link.
        </p>
      </div>
    </div>
  );
}
