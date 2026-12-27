import { redirect } from 'next/navigation';
import { getOrders } from '@/lib/order-service';
import { getSession, hasPermission } from '@/lib/auth';
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from '@/lib/constants';
import { formatDateTime, formatMoneySmart } from '@/lib/utils';
import { AdminOrderActions } from '@/components/admin-order-actions';

export const metadata = { title: 'Orders — Admin' };
export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'orders.view')) redirect('/admin/login');

  const orders = await getOrders();
  return (
    <div>
      <h1 className="section-title text-3xl md:text-4xl text-slate-900">Orders</h1>
      <p className="text-slate-500 mt-2 mb-6">
        Review orders, reconcile pending payments and record manual fulfillments. Refund approvals update the ledger only — return the funds to the customer from your Chargily Pay dashboard.
      </p>
      {orders.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-slate-500">No orders yet.</div>
      ) : (
        <div className="glass rounded-2xl overflow-x-auto">
          <table>
            <thead><tr><th>Reference</th><th>Status</th><th>Payment</th><th>Total</th><th>Supplier ref</th><th>Actions</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>
                    <div className="font-mono text-xs text-slate-700">{o.reference}</div>
                    <div className="text-[11px] text-slate-500">{formatDateTime(o.createdAt)}</div>
                    <div className="text-xs text-slate-500 mt-1">{o.items[0]?.productName}{o.items.length > 1 ? ` +${o.items.length - 1}` : ''}</div>
                  </td>
                  <td><span className="chip">{ORDER_STATUS_LABELS[o.status] ?? o.status}</span></td>
                  <td className="text-xs text-slate-600">
                    <div>{PAYMENT_STATUS_LABELS[o.paymentStatus] ?? o.paymentStatus}</div>
                    <div className="text-[11px] text-slate-500">Chargily Pay</div>
                  </td>
                  <td className="font-semibold text-slate-900">{formatMoneySmart(o.totalMinor, o.currency)}</td>
                  <td className="font-mono text-[11px] text-slate-500">{o.supplierTransactionRef ?? '—'}</td>
                  <td>
                    <AdminOrderActions
                      orderId={o.id}
                      status={o.status}
                      paymentStatus={o.paymentStatus}
                      hasDelivery={Boolean(o.delivery)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
