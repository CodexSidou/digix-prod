import { redirect } from 'next/navigation';
import { listCategories, listProducts } from '@/lib/catalog';
import { getSession, hasPermission } from '@/lib/auth';
import { formatMoneySmart } from '@/lib/utils';

export const metadata = { title: 'Products — Admin' };
export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  const session = await getSession();
  if (!session || !hasPermission(session.role, 'products.manage')) redirect('/admin');

  const [products, categories] = await Promise.all([listProducts({ includeInactive: true }), listCategories()]);
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <div>
      <h1 className="section-title text-3xl md:text-4xl text-slate-900">Products</h1>
      <p className="text-slate-500 mt-2 mb-6">
        Catalog stored in Supabase with variants, regions and availability. The catalog is seeded by migration 0002; editing products is done through SQL or the Supabase dashboard until an editing UI is added. Inactive and draft products are listed here.
      </p>

      {products.length === 0 ? (
        <div className="glass rounded-2xl p-10 text-center text-slate-500">No products found. Apply the migrations in supabase/migrations to seed the catalog.</div>
      ) : (
        <div className="glass rounded-2xl overflow-x-auto">
          <table>
            <thead><tr><th>Product</th><th>Category</th><th>Platform</th><th>Regions</th><th>Variants</th><th>From</th><th>Status</th></tr></thead>
            <tbody>
              {products.map((p) => {
                const prices = p.variants.map((v) => v.retailPriceMinor);
                const min = prices.length > 0 ? Math.min(...prices) : null;
                const minCurrency = p.variants[0]?.currency ?? 'DZD';
                return (
                  <tr key={p.id}>
                    <td>
                      <div className="text-slate-900 font-medium">{p.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono">{p.slug}</div>
                    </td>
                    <td className="text-sm text-slate-600">{categoryName.get(p.categoryId) ?? '—'}</td>
                    <td className="text-sm">{p.platform}</td>
                    <td className="text-xs">{p.regions.join(', ') || '—'}</td>
                    <td>
                      {p.variants.length === 0 ? (
                        <span className="text-xs text-slate-500">No variants</span>
                      ) : (
                        <ul className="space-y-1">
                          {p.variants.map((v) => (
                            <li key={v.id} className="text-xs text-slate-600">
                              <span className="text-slate-900">{v.label}</span> · {formatMoneySmart(v.retailPriceMinor, v.currency)} · {v.region} · stock {v.stockCount} · {v.deliveryType}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="font-semibold text-slate-900">{min === null ? '—' : formatMoneySmart(min, minCurrency)}</td>
                    <td><span className="chip capitalize">{p.status}</span></td>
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
