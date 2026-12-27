import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { ProductCard } from '@/components/product-card';
import { SetupNotice } from '@/components/setup-notice';
import { getCategoryBySlug, listProducts } from '@/lib/catalog';
import { SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import type { Category, Product } from '@/types';

export const dynamic = 'force-dynamic';

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSupabasePublicConfigured()) {
    return (
      <div className="container-shell py-10">
        <SetupNotice hint={SUPABASE_SETUP_HINT} />
      </div>
    );
  }

  let category: Category | null = null;
  let allProducts: Product[] = [];
  let loadError = '';
  try {
    [category, allProducts] = await Promise.all([getCategoryBySlug(slug), listProducts()]);
  } catch (error) {
    loadError = error instanceof Error ? error.message : 'Could not load the category.';
  }
  if (loadError) {
    return (
      <div className="container-shell py-10">
        <SetupNotice title="Category not available" hint={loadError} />
      </div>
    );
  }
  if (!category) notFound();

  const list = allProducts.filter((p) => p.categoryId === category.id);

  return (
    <div className="container-shell py-10 md:py-12">
      <nav className="flex items-center gap-1.5 text-xs text-slate-500 mb-6" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
        <ChevronRight size={13} />
        <Link href="/store" className="hover:text-slate-900 transition-colors">Store</Link>
        <ChevronRight size={13} />
        <span className="text-slate-700">{category.name}</span>
      </nav>

      <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-7 md:p-10 mb-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-emerald-500/10 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Category</div>
            <h1 className="section-title text-4xl md:text-5xl text-slate-900 mt-2">{category.name}</h1>
            <p className="text-slate-600 mt-3 max-w-xl">{category.description}</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-sm font-medium text-slate-700 self-start md:self-auto">
            {list.length} item{list.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center">
          <p className="text-slate-700 font-medium">No products in this category yet.</p>
          <p className="text-sm text-slate-500 mt-1">Explore the rest of our catalog while new listings are added.</p>
          <Link href="/store" className="btn-secondary mt-6">Browse all products</Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {list.map((p, idx) => <ProductCard key={p.id} product={p} priority={idx === 0} />)}
        </div>
      )}
    </div>
  );
}