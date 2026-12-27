import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { getOrdersForUser } from '@/lib/order-service';
import { formatDate, formatMoneySmart } from '@/lib/utils';
import { ORDER_STATUS_LABELS } from '@/lib/constants';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'My orders' };

export default async function OrdersPage() {
  const session = await getSession();
  if (!session) redirect('/login?next=/account/orders');
  const orders = await getOrdersForUser(session.uid);

  return (
    <div className="container-shell py-10">
      <h1 className="section-title text-4xl text-white">My orders</h1>
      <p className="text-[#94A3B8] mt-2 mb-8">Order history for {session.email}</p>

      {orders.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center">
          <p className="text-[#C7D2E1]">No orders yet.</p>
          <Link href="/store" className="btn-primary mt-5">Start shopping</Link>
        </div>
      ) : (
        <div className="glass rounded-2xl overflow-x-auto">
          <table>
            <thead>
              <tr><th>Reference</th><th>Status</th><th>Items</th><th>Total</th><th>Created</th><th></th></tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="font-mono text-xs text-[#D7E1F0]">{o.reference}</td>
                  <td><span className="chip">{ORDER_STATUS_LABELS[o.status] ?? o.status}</span></td>
                  <td className="text-sm text-[#B7C5D8]">{o.items.map((i) => `${i.productName} × ${i.quantity}`).join(', ')}</td>
                  <td className="font-semibold text-white">{formatMoneySmart(o.totalMinor, o.currency)}</td>
                  <td className="text-xs text-[#94A3B8]">{formatDate(o.createdAt)}</td>
                  <td><Link href={`/account/orders/${o.id}`} className="text-sm text-[#A78BFA] hover:text-white font-semibold">View</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
