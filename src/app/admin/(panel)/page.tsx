import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getOrders, getSettings } from '@/lib/order-service';
import { listOffers, listProducts, listSuppliers } from '@/lib/catalog';
import { getSession, hasPermission } from '@/lib/auth';
import { supplierManager } from '@/lib/supplier-adapters';
import { calculateContribution } from '@/lib/pricing';
import { formatMoneySmart } from '@/lib/utils';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '@/lib/constants';
import { DollarSign, ShoppingCart, PackageCheck, AlertTriangle, TrendingUp, Truck, ArrowRight } from 'lucide-react';

export const metadata = { title: 'Admin overview' };
export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'orders.view')) redirect('/admin/login');

  const [orders, settings, suppliers, offers, products] = await Promise.all([
    getOrders(),
    getSettings(),
    listSuppliers(),
    listOffers(),
    listProducts({ includeInactive: true })
  ]);

  const currency = settings.defaultCurrency;
  const delivered = orders.filter((o) => o.delivery || ['DELIVERED', 'FULFILLED'].includes(o.status));
  const pending = orders.filter((o) => !['DELIVERED', 'FULFILLED', 'REFUNDED', 'CANCELLED'].includes(o.status));
  const attention = orders.filter((o) => ['PURCHASE_FAILED', 'MANUAL_REVIEW', 'REFUND_PENDING'].includes(o.status));
  const salesMinor = orders
    .filter((o) => o.paymentStatus === 'succeeded')
    .reduce((sum, o) => sum + o.totalMinor, 0);

  const cheapestByVariant = new Map<string, number>();
  for (const offer of offers) {
    if (!offer.enabled) continue;
    const current = cheapestByVariant.get(offer.variantId);
    if (current === undefined || offer.costMinor < current) cheapestByVariant.set(offer.variantId, offer.costMinor);
  }
  let estContribution = 0;
  for (const order of orders) {
    if (order.paymentStatus !== 'succeeded') continue;
    for (const item of order.items) {
      const cost = cheapestByVariant.get(item.variantId);
      if (cost === undefined) continue;
      const result = calculateContribution({
        retailMinor: item.unitPriceMinor * item.quantity,
        supplierCostMinor: cost * item.quantity,
        paymentFeeBps: 250,
        paymentFeeFixedMinor: 25,
        fxFeeBps: 0,
        refundReserveBps: 200,
        otherCostMinor: 0
      });
      estContribution += result.contributionMinor;
    }
  }

  const stats = [
    { label: 'Paid sales (gross)', value: formatMoneySmart(salesMinor, currency), icon: DollarSign, note: 'Orders with a confirmed payment', accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/25' },
    { label: 'Orders', value: String(orders.length), icon: ShoppingCart, note: `${pending.length} open`, accent: 'text-violet-300 bg-violet-500/15 border-violet-400/25' },
    { label: 'Deliveries', value: String(delivered.length), icon: PackageCheck, note: 'Fulfilled orders with a delivery on file', accent: 'text-sky-300 bg-sky-500/15 border-sky-400/25' },
    { label: 'Estimated contribution', value: formatMoneySmart(estContribution, currency), icon: TrendingUp, note: 'Estimate from cheapest enabled offer, not realized profit', accent: 'text-indigo-300 bg-indigo-500/15 border-indigo-400/25' },
    { label: 'Needs attention', value: String(attention.length), icon: AlertTriangle, note: 'Purchase failed / manual review / refund pending', accent: attention.length > 0 ? 'text-amber-300 bg-amber-500/15 border-amber-400/25' : 'text-[#94a3b8] bg-white/[0.04] border-white/[0.08]' }
  ];

  return (
    <div>
      <div className="mb-7">
        <div className="eyebrow">Admin</div>
        <h1 className="section-title text-4xl text-white mt-2">Overview</h1>
        <p className="text-[#94a3b8] mt-1.5 text-sm">Live numbers from the database. Estimated contribution is clearly distinguished from realized profit.</p>
      </div>

      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="surface-card rounded-2xl p-5">
            <div className={`h-9 w-9 rounded-xl border grid place-items-center mb-4 ${s.accent}`}>
              <s.icon size={18} />
            </div>
            <div className="text-xs font-medium text-[#94a3b8]">{s.label}</div>
            <div className="text-2xl font-bold text-white mt-1 tabular-nums">{s.value}</div>
            <div className="text-[11px] text-[#64748b] mt-1.5 leading-4">{s.note}</div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mt-6">
        <div className="surface-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white flex items-center gap-2"><Truck size={18} className="text-[#a78bfa]" /> Suppliers</h2>
            <Link href="/admin/suppliers" className="text-xs font-semibold text-[#a78bfa] hover:text-white inline-flex items-center gap-1">
              View all <ArrowRight size={13} />
            </Link>
          </div>
          {suppliers.length === 0 ? (
            <p className="text-sm text-[#94a3b8]">No suppliers configured yet.</p>
          ) : (
            <ul className="space-y-2">
              {suppliers.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-2 rounded-xl bg-[#070910]/60 border border-white/[0.06] px-3.5 py-2.5 text-sm">
                  <div>
                    <div className="text-[#e2e8f0] font-medium">{s.name}</div>
                    <div className="text-[11px] text-[#64748b]">{supplierManager.labelFor(s.adapter)} adapter</div>
                  </div>
                  <span className={`text-xs font-semibold capitalize ${s.status === 'healthy' ? 'text-emerald-300' : s.status === 'unconfigured' ? 'text-[#94a3b8]' : 'text-amber-300'}`}>
                    {s.enabled ? s.status : 'disabled'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="surface-card rounded-2xl p-5">
          <h2 className="font-semibold text-white mb-4">Automation status</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between py-1 border-b border-white/[0.05]"><span className="text-[#94a3b8]">Auto-purchase</span><span className={`font-semibold ${settings.autoPurchaseEnabled ? 'text-emerald-300' : 'text-amber-300'}`}>{settings.autoPurchaseEnabled ? 'Enabled' : 'Disabled'}</span></div>
            <div className="flex justify-between py-1 border-b border-white/[0.05]"><span className="text-[#94a3b8]">Emergency stop</span><span className={`font-semibold ${settings.emergencyStop ? 'text-red-300' : 'text-emerald-300'}`}>{settings.emergencyStop ? 'ACTIVE' : 'Off'}</span></div>
            <div className="flex justify-between py-1 border-b border-white/[0.05]"><span className="text-[#94a3b8]">Minimum margin</span><span className="text-white font-semibold tabular-nums">{settings.minProfitMarginPercent}%</span></div>
            <div className="flex justify-between py-1 border-b border-white/[0.05]"><span className="text-[#94a3b8]">Max order amount</span><span className="text-white font-semibold tabular-nums">{formatMoneySmart(settings.maxOrderAmountMinor, settings.defaultCurrency)}</span></div>
            <div className="flex justify-between py-1"><span className="text-[#94a3b8]">Automatic supplier adapters</span><span className="text-amber-300 font-medium">None configured</span></div>
          </div>
          <Link href="/admin/settings" className="btn-secondary mt-5 !py-2 !px-3.5 !text-xs">Manage automation</Link>
        </div>
      </div>

      <div className="surface-card rounded-2xl p-5 mt-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Recent orders</h2>
          <Link href="/admin/orders" className="text-xs font-semibold text-[#a78bfa] hover:text-white inline-flex items-center gap-1">
            View all <ArrowRight size={13} />
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="text-sm text-[#94a3b8]">No orders yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table>
              <thead><tr><th>Reference</th><th>Status</th><th>Total</th><th>Payment</th><th></th></tr></thead>
              <tbody>
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id}>
                    <td className="font-mono text-xs text-[#cbd5e1]">{o.reference}</td>
                    <td><span className="chip">{ORDER_STATUS_LABELS[o.status] ?? o.status}</span></td>
                    <td className="font-semibold text-white tabular-nums">{formatMoneySmart(o.totalMinor, o.currency)}</td>
                    <td className="text-xs text-[#94a3b8]">{PAYMENT_STATUS_LABELS[o.paymentStatus] ?? o.paymentStatus}</td>
                    <td className="text-right"><Link href="/admin/orders" className="text-xs font-semibold text-[#a78bfa] hover:text-white">Manage</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-[#64748b] mt-4">Catalog: {products.length} products · {suppliers.length} suppliers · {offers.length} offers.</p>
    </div>
  );
}
