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
      <nav className="flex items-center gap-1.5 text-xs text-[#64748b] mb-6" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-white transition-colors">Home</Link>
        <ChevronRight size={13} />
        <Link href="/store" className="hover:text-white transition-colors">Store</Link>
        <ChevronRight size={13} />
        <span className="text-[#cbd5e1]">{category.name}</span>
      </nav>

      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#101526] via-[#0d111c] to-[#090d18] p-7 md:p-10 mb-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#3b82f6]/15 blur-3xl" />
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="eyebrow">Category</div>
            <h1 className="section-title text-4xl md:text-5xl text-white mt-2">{category.name}</h1>
            <p className="text-[#94a3b8] mt-3 max-w-xl">{category.description}</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-4 py-1.5 text-sm font-medium text-[#cbd5e1] self-start md:self-auto">
            {list.length} item{list.length === 1 ? '' : 's'}
          </span>
        </div>
      </div>

      {list.length === 0 ? (
        <div className="surface-card rounded-3xl p-12 text-center">
          <p className="text-[#cbd5e1] font-medium">No products in this category yet.</p>
          <p className="text-sm text-[#64748b] mt-1">Explore the rest of our catalog while new listings are added.</p>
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
