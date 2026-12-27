import { redirect } from 'next/navigation';
import { getOrders, getTransactions } from '@/lib/order-service';
import { getSession, hasPermission } from '@/lib/auth';
import { formatDateTime, formatMoneySmart } from '@/lib/utils';

export const metadata = { title: 'Transactions — Admin' };
export const dynamic = 'force-dynamic';

const TYPE_LABELS: Record<string, string> = {
  sale: 'Sale',
  supplier_purchase: 'Supplier purchase',
  refund: 'Refund'
};

export default async function AdminTransactionsPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'orders.view')) redirect('/admin/login');

  const [transactions, orders] = await Promise.all([getTransactions(), getOrders()]);
  const orderById = new Map(orders.map((o) => [o.id, o]));
  const currency = transactions[0]?.currency ?? 'DZD';
  const salesMinor = transactions.filter((t) => t.type === 'sale').reduce((s, t) => s + t.amountMinor, 0);
  const purchasesMinor = transactions
    .filter((t) => t.type === 'supplier_purchase')
    .reduce((s, t) => s + t.amountMinor, 0);
  const refundsMinor = transactions.filter((t) => t.type === 'refund').reduce((s, t) => s + t.amountMinor, 0);

  return (
    <div>
      <h1 className="section-title text-3xl md:text-4xl text-slate-900">Transactions & financial ledger</h1>
      <p className="text-slate-500 mt-2 mb-6">
        Ledger entries written when a payment is confirmed, a manual supplier purchase is recorded, or a refund is approved. Amounts are in the order currency; supplier purchases and refunds are negative.
      </p>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <div className="glass rounded-2xl p-5">
          <div className="text-xs text-slate-500">Sales (confirmed payments)</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{formatMoneySmart(salesMinor, currency)}</div>
        </div>
        <div className="glass rounded-2xl p-5">
          <div className="text-xs text-slate-500">Supplier purchase cost recorded</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{formatMoneySmart(purchasesMinor, currency)}</div>
        </div>
        <div className="glass rounded-2xl p-5">
          <div className="text-xs text-slate-500">Refunds recorded</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">{formatMoneySmart(refundsMinor, currency)}</div>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-slate-500">No transactions yet.</div>
      ) : (
        <div className="glass rounded-2xl overflow-x-auto">
          <table>
            <thead><tr><th>Time</th><th>Order</th><th>Type</th><th>Amount</th><th>Reference</th></tr></thead>
            <tbody>
              {transactions.map((t) => {
                const order = orderById.get(t.orderId);
                return (
                  <tr key={t.id}>
                    <td className="text-xs text-slate-500">{formatDateTime(t.createdAt)}</td>
                    <td>
                      <div className="font-mono text-xs text-slate-700">{order?.reference ?? t.orderId.slice(0, 8)}</div>
                      {order && <div className="text-[11px] text-slate-500">{order.status}</div>}
                    </td>
                    <td className="text-sm">{TYPE_LABELS[t.type] ?? t.type}</td>
                    <td className={`font-semibold ${t.amountMinor < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{formatMoneySmart(t.amountMinor, t.currency)}</td>
                    <td className="font-mono text-[11px] text-slate-500 break-all">{t.reference || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-xs text-slate-500 mt-3">
        Supplier purchase cost is recorded at the cheapest enabled offer price when an operator records a manual fulfillment. Payment fees are charged by Chargily Pay separately and are not in this ledger.
      </p>
    </div>
  );
}
