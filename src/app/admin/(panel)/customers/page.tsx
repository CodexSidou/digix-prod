import { redirect } from 'next/navigation';
import { listProfiles } from '@/lib/catalog';
import { getOrders } from '@/lib/order-service';
import { getSession, hasPermission } from '@/lib/auth';
import { formatMoneySmart } from '@/lib/utils';

export const metadata = { title: 'Customers — Admin' };
export const dynamic = 'force-dynamic';

export default async function AdminCustomersPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'orders.view')) redirect('/admin/login');

  const [profiles, orders] = await Promise.all([listProfiles(), getOrders()]);
  const paidByUser = new Map<string, { count: number; totalMinor: number }>();
  for (const order of orders) {
    if (order.paymentStatus !== 'succeeded') continue;
    const current = paidByUser.get(order.userId) ?? { count: 0, totalMinor: 0 };
    current.count += 1;
    current.totalMinor += order.totalMinor;
    paidByUser.set(order.userId, current);
  }

  return (
    <div>
      <h1 className="section-title text-3xl md:text-4xl text-slate-900">Customers</h1>
      <p className="text-slate-500 mt-2 mb-6">Profiles stored in Supabase Auth and the DIGIX profiles table. Row Level Security lets each customer read only their own records.</p>
      {profiles.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-slate-500">No customer profiles yet.</div>
      ) : (
        <div className="glass rounded-2xl overflow-x-auto">
          <table>
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Paid orders</th><th>Paid total</th></tr></thead>
            <tbody>
              {profiles.map((u) => {
                const paid = paidByUser.get(u.id);
                return (
                  <tr key={u.id}>
                    <td className="text-slate-900 font-medium">{u.name}</td>
                    <td className="text-sm text-slate-600">{u.email}</td>
                    <td><span className="chip capitalize">{u.role.replace('_', ' ')}</span></td>
                    <td>{paid?.count ?? 0}</td>
                    <td>{formatMoneySmart(paid?.totalMinor ?? 0, 'DZD')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
