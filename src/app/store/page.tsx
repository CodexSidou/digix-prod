import Link from 'next/link';
import { Search, SlidersHorizontal } from 'lucide-react';
import { ProductCard } from '@/components/product-card';
import { SetupNotice } from '@/components/setup-notice';
import { listCategories, listProducts } from '@/lib/catalog';
import { SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import type { Category, Product } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Store' };

export default async function StorePage({
  searchParams
}: {
  searchParams: Promise<{ q?: string; category?: string; platform?: string; sort?: string }>;
}) {
  const sp = await searchParams;
  const q = sp.q?.trim() || '';
  const category = sp.category || '';
  const platform = sp.platform || '';
  const sort = sp.sort || 'featured';

  let products: Product[] = [];
  let categories: Category[] = [];
  let loadError = '';

  if (!isSupabasePublicConfigured()) {
    loadError = SUPABASE_SETUP_HINT;
  } else {
    try {
      [products, categories] = await Promise.all([listProducts(), listCategories()]);
    } catch (error) {
      loadError = error instanceof Error ? error.message : 'Could not load the catalog.';
    }
  }

  let list = products;
  const needle = q.toLowerCase();
  if (needle) {
    list = list.filter((p) =>
      [p.name, p.description, p.platform, ...p.tags, ...p.variants.map((v) => v.label)]
        .join(' ')
        .toLowerCase()
        .includes(needle)
    );
  }
  if (category) {
    const c = categories.find((x) => x.slug === category);
    if (c) list = list.filter((p) => p.categoryId === c.id);
  }
  if (platform) list = list.filter((p) => p.platform.toLowerCase() === platform.toLowerCase());
  if (sort === 'price-asc') {
    list = [...list].sort(
      (a, b) =>
        Math.min(...a.variants.map((v) => v.retailPriceMinor)) -
        Math.min(...b.variants.map((v) => v.retailPriceMinor))
    );
  }
  if (sort === 'price-desc') {
    list = [...list].sort(
      (a, b) =>
        Math.min(...b.variants.map((v) => v.retailPriceMinor)) -
        Math.min(...a.variants.map((v) => v.retailPriceMinor))
    );
  }
  if (sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));

  const platforms = Array.from(new Set(products.map((p) => p.platform)));
  const hasFilters = Boolean(q || category || platform || sort !== 'featured');

  return (
    <div className="container-shell py-10 md:py-12">
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#101526] via-[#0d111c] to-[#090d18] p-7 md:p-10 mb-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#7c3aed]/20 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="eyebrow">DIGIX Store</div>
            <h1 className="section-title text-4xl md:text-5xl text-white mt-2">All digital products</h1>
            <p className="text-[#94a3b8] mt-3 max-w-xl">
              Game keys, gift cards and top-ups with clear region labels and verified pricing in DZD.
            </p>
          </div>
          {!loadError && (
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-4 py-1.5 text-sm font-medium text-[#cbd5e1] self-start md:self-auto">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              {list.length} product{list.length === 1 ? '' : 's'}
            </div>
          )}
        </div>
      </div>

      {loadError ? (
        <SetupNotice title="Store catalog not available" hint={loadError} />
      ) : (
        <>
          {/* Quick category pills */}
          {categories.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-3 mb-4" aria-label="Quick category filter">
              <Link
                href="/store"
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                  !category
                    ? 'bg-[#7c3aed] border-[#7c3aed] text-white'
                    : 'bg-white/[0.03] border-white/[0.08] text-[#94a3b8] hover:text-white hover:border-white/20'
                }`}
              >
                All
              </Link>
              {categories.map((c) => {
                const active = category === c.slug;
                return (
                  <Link
                    key={c.id}
                    href={`/store?category=${encodeURIComponent(c.slug)}`}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors ${
                      active
                        ? 'bg-[#7c3aed] border-[#7c3aed] text-white'
                        : 'bg-white/[0.03] border-white/[0.08] text-[#94a3b8] hover:text-white hover:border-white/20'
                    }`}
                  >
                    {c.name}
                  </Link>
                );
              })}
            </div>
          )}

          {/* Filter bar */}
          <form className="surface-card rounded-2xl p-3.5 mb-8 grid md:grid-cols-12 gap-3 items-center">
            <div className="relative md:col-span-4">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b] pointer-events-none" />
              <input
                name="q"
                defaultValue={q}
                placeholder="Search games, cards, platforms..."
                className="w-full !pl-10"
                aria-label="Search products"
              />
            </div>
            <select name="category" defaultValue={category} aria-label="Category" className="md:col-span-3">
              <option value="">All categories</option>
              {categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
            </select>
            <select name="platform" defaultValue={platform} aria-label="Platform" className="md:col-span-2">
              <option value="">All platforms</option>
              {platforms.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <div className="flex gap-2 md:col-span-3">
              <select name="sort" defaultValue={sort} aria-label="Sort" className="flex-1 min-w-0">
                <option value="featured">Featured</option>
                <option value="price-asc">Price: low → high</option>
                <option value="price-desc">Price: high → low</option>
                <option value="name">Name</option>
              </select>
              <button type="submit" className="btn-primary !px-4 !py-2.5 shrink-0">
                <SlidersHorizontal size={15} />
                Filter
              </button>
            </div>
          </form>

          {list.length === 0 ? (
            <div className="surface-card rounded-3xl p-12 text-center">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-white/[0.04] border border-white/[0.08] grid place-items-center text-[#94a3b8] mb-4">
                <Search size={22} />
              </div>
              <h2 className="text-xl font-semibold text-white">No products found</h2>
              <p className="text-[#94a3b8] mt-2 text-sm">Try a different search query or clear your active filters.</p>
              {hasFilters && (
                <Link href="/store" className="btn-secondary mt-6">Clear filters</Link>
              )}
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {list.map((p, idx) => <ProductCard key={p.id} product={p} priority={idx === 0} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
