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
      <h1 className="section-title text-3xl md:text-4xl text-white">Suppliers</h1>
      <p className="text-[#94A3B8] mt-2 mb-6">
        Authorized supplier offers and adapters stored in the database. Manual fulfillment is the only live path: an operator buys the item and records the delivered key in Admin → Orders.
      </p>

      {suppliers.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-[#94A3B8]">No suppliers configured. Apply the migrations in supabase/migrations to seed the catalog.</div>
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
                    <h2 className="font-semibold text-white">{supplier.name}</h2>
                    <p className="text-xs text-[#94A3B8] mt-1">Adapter: {adapter.label} ({supplier.adapter}) · {supplier.slug}</p>
                  </div>
                  <span className={`chip capitalize ${state === 'healthy' ? 'text-[#86EFAC]' : state === 'unconfigured' ? 'text-[#94A3B8]' : 'text-amber-200'}`}>{state}</span>
                </div>
                <p className="text-sm text-[#B7C5D8] mt-3">{supplier.notes || 'No notes.'}</p>
                <div className="mt-4 grid grid-cols-4 gap-2 text-xs">
                  <div className="rounded-lg bg-white/[0.02] border border-white/5 p-2"><div className="text-[#94A3B8]">Reliability</div><div className="font-semibold text-white mt-0.5">{supplier.reliabilityScore}%</div></div>
                  <div className="rounded-lg bg-white/[0.02] border border-white/5 p-2"><div className="text-[#94A3B8]">Offers</div><div className="font-semibold text-white mt-0.5">{count}</div></div>
                  <div className="rounded-lg bg-white/[0.02] border border-white/5 p-2"><div className="text-[#94A3B8]">Refunds</div><div className="font-semibold text-white mt-0.5">{supplier.supportsRefund ? 'Supported' : 'Not supported'}</div></div>
                  <div className="rounded-lg bg-white/[0.02] border border-white/5 p-2"><div className="text-[#94A3B8]">Purchase</div><div className="font-semibold text-white mt-0.5">{adapter.supportsAutoPurchase ? 'Automatic' : 'Manual'}</div></div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="glass rounded-2xl overflow-x-auto mt-6">
        <div className="p-5 pb-0"><h2 className="font-semibold text-white">Supplier offers</h2></div>
        {offers.length === 0 ? (
          <p className="p-5 text-sm text-[#94A3B8]">No supplier offers configured.</p>
        ) : (
          <table>
            <thead><tr><th>Supplier</th><th>Variant</th><th>Region</th><th>Cost</th><th>Stock</th><th>Reliability</th><th>Delivery avg</th><th>Enabled</th></tr></thead>
            <tbody>
              {offers.map((o) => (
                <tr key={o.id}>
                  <td className="text-white text-sm">{o.supplierName}</td>
                  <td className="text-xs text-[#B7C5D8]">{variantLabel.get(o.variantId) ?? o.variantId}</td>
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

      <div className="rounded-2xl border border-amber-400/25 bg-amber-400/5 p-4 mt-4 flex gap-3 text-sm text-amber-100">
        <ShieldAlert size={18} className="shrink-0 mt-0.5" />
        <div>
          Xsolla and Digital Codes are registered adapter names only — they are not connected, and no endpoint is invented for them. Automatic purchasing stays unavailable until an adapter is built from official supplier documentation with approved credentials. Paid orders always wait for operator action.
        </div>
      </div>
    </div>
  );
}
