import { redirect } from 'next/navigation';
import { listOffers, listProducts, listSuppliers } from '@/lib/catalog';
import { getSession, hasPermission } from '@/lib/auth';
import { supplierManager } from '@/lib/supplier-adapters';
import { formatMoneySmart } from '@/lib/utils';
import { ShieldAlert } from 'lucide-react';

export const metadata = { title: 'Suppliers — Admin' };
export const dynamic = 'force-dynamic';

export default async function AdminSuppliersPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'suppliers.manage')) redirect('/admin');

  const [suppliers, offers, products] = await Promise.all([
    listSuppliers(),
    listOffers(),
    listProducts({ includeInactive: true })
  ]);
  const variantLabel = new Map<string, string>();
  for (const product of products) {
    for (const variant of product.variants) {
      variantLabel.set(variant.id, `${product.name} — ${variant.label}`);
    }
  }

  return (
    <div>
      <h1 className="section-title text-3xl md:text-4xl text-slate-900">Suppliers</h1>
      <p className="text-slate-500 mt-2 mb-6">
        Authorized supplier offers and adapters stored in the database. Manual fulfillment is the only live path: an operator buys the item and records the delivered key in Admin → Orders.
      </p>

      {suppliers.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-slate-500">No suppliers configured. Apply the migrations in supabase/migrations to seed the catalog.</div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {suppliers.map((supplier) => {
            const adapter = supplierManager.getByAdapter(supplier.adapter);
            const count = offers.filter((o) => o.supplierId === supplier.id).length;
            const state = supplier.enabled ? supplier.status : 'disabled';
            return (
              <div key={supplier.id} className="glass rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-semibold text-slate-900">{supplier.name}</h2>
                    <p className="text-xs text-slate-500 mt-1">Adapter: {adapter.label} ({supplier.adapter}) · {supplier.slug}</p>
                  </div>
                  <span className={`chip capitalize ${state === 'healthy' ? 'text-emerald-700' : state === 'unconfigured' ? 'text-slate-500' : 'text-amber-700'}`}>{state}</span>
                </div>
                <p className="text-sm text-slate-600 mt-3">{supplier.notes || 'No notes.'}</p>
                <div className="mt-4 grid grid-cols-4 gap-2 text-xs">
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2"><div className="text-slate-500">Reliability</div><div className="font-semibold text-slate-900 mt-0.5">{supplier.reliabilityScore}%</div></div>
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2"><div className="text-slate-500">Offers</div><div className="font-semibold text-slate-900 mt-0.5">{count}</div></div>
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2"><div className="text-slate-500">Refunds</div><div className="font-semibold text-slate-900 mt-0.5">{supplier.supportsRefund ? 'Supported' : 'Not supported'}</div></div>
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-2"><div className="text-slate-500">Purchase</div><div className="font-semibold text-slate-900 mt-0.5">{adapter.supportsAutoPurchase ? 'Automatic' : 'Manual'}</div></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="glass rounded-2xl overflow-x-auto mt-6">
        <div className="p-5 pb-0"><h2 className="font-semibold text-slate-900">Supplier offers</h2></div>
        {offers.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">No supplier offers configured.</p>
        ) : (
          <table>
            <thead><tr><th>Supplier</th><th>Variant</th><th>Region</th><th>Cost</th><th>Stock</th><th>Reliability</th><th>Delivery avg</th><th>Enabled</th></tr></thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id}>
                  <td className="text-slate-900 text-sm">{o.supplierName}</td>
                  <td className="text-xs text-slate-600">{variantLabel.get(o.variantId) ?? o.variantId}</td>
                  <td>{o.region}</td>
                  <td>{formatMoneySmart(o.costMinor, o.currency)}</td>
                  <td>{o.stock}</td>
                  <td>{o.reliabilityScore}%</td>
                  <td>{o.avgDeliverySeconds}s</td>
                  <td>{o.enabled ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 mt-4 flex gap-3 text-sm text-amber-800">
        <ShieldAlert size={18} className="shrink-0 mt-0.5" />
        <div>
          Xsolla and Digital Codes are registered adapter names only — they are not connected, and no endpoint is invented for them. Automatic purchasing stays unavailable until an adapter is built from official supplier documentation with approved credentials. Paid orders always wait for operator action.
        </div>
      </div>
    </div>
  );
}
