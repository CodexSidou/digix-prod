import Link from 'next/link';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import { ShieldCheck, Zap, AlertTriangle, ChevronRight, Globe, Info } from 'lucide-react';
import { AddToCart } from '@/components/add-to-cart';
import { PlatformBadge } from '@/components/platform-badge';
import { SetupNotice } from '@/components/setup-notice';
import { getProductBySlug, listCategories } from '@/lib/catalog';
import { SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import type { Category, Product } from '@/types';

export const dynamic = 'force-dynamic';

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isSupabasePublicConfigured()) {
    return (
      <div className="container-shell py-10">
        <SetupNotice hint={SUPABASE_SETUP_HINT} />
      </div>
    );
  }

  let product: Product | null = null;
  let categories: Category[] = [];
  let loadError = '';
  try {
    [product, categories] = await Promise.all([getProductBySlug(slug), listCategories()]);
  } catch (error) {
    loadError = error instanceof Error ? error.message : 'Could not load the product.';
  }
  if (loadError) {
    return (
      <div className="container-shell py-10">
        <SetupNotice title="Product not available" hint={loadError} />
      </div>
    );
  }
  if (!product) notFound();

  const category = categories.find((c) => c.id === product.categoryId);
  const hasInstant = product.variants.some((v) => v.deliveryType === 'instant');

  return (
    <div className="container-shell py-8 md:py-12">
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 mb-6" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
        <ChevronRight size={13} />
        <Link href="/store" className="hover:text-slate-900 transition-colors">Store</Link>
        {category && (
          <>
            <ChevronRight size={13} />
            <Link href={`/categories/${category.slug}`} className="hover:text-slate-900 transition-colors">{category.name}</Link>
          </>
        )}
        <ChevronRight size={13} />
        <span className="text-slate-700">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="relative rounded-3xl overflow-hidden bg-white neon-border">
            <div className="relative aspect-[4/5] bg-slate-100">
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-white/50 via-transparent to-transparent" />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                <PlatformBadge platform={product.platform} />
                {hasInstant && (
                  <span className="chip !bg-cyan-50 !border-cyan-200 !text-cyan-700">
                    <Zap size={11} className="fill-cyan-600 text-cyan-600" />
                    Instant eligible
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="flex flex-wrap gap-2 mb-4">
            <PlatformBadge platform={product.platform} />
            {category && <span className="chip !bg-slate-100 !border-slate-200 !text-slate-700">{category.name}</span>}
            {product.regions.map((r) => (
              <span key={r} className="chip !bg-blue-50 !border-blue-200 !text-blue-700">
                <Globe size={11} />
                {r}
              </span>
            ))}
          </div>

          <h1 className="section-title text-4xl md:text-5xl text-slate-900">{product.name}</h1>
          <p className="text-slate-600 mt-4 leading-7 text-base md:text-lg">{product.description}</p>

          <div className="mt-7 surface-card rounded-3xl p-6">
            <AddToCart product={product} />
          </div>

          <div className="mt-6 grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4 flex gap-3.5">
              <div className="h-9 w-9 rounded-xl bg-emerald-50 border border-emerald-200 grid place-items-center text-emerald-700 shrink-0">
                <Zap size={17} />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Delivery</div>
                <div className="text-xs text-slate-600 mt-1 leading-5">
                  {hasInstant
                    ? 'Instant delivery for eligible variants after verified payment; other variants are fulfilled manually.'
                    : 'Manual fulfilment after verified payment — our team purchases the item and attaches your key to your order.'}
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 p-4 flex gap-3.5">
              <div className="h-9 w-9 rounded-xl bg-teal-50 border border-teal-200 grid place-items-center text-teal-700 shrink-0">
                <ShieldCheck size={17} />
              </div>
              <div>
                <div className="text-sm font-semibold text-slate-900">Secure delivery</div>
                <div className="text-xs text-slate-600 mt-1 leading-5">
                  AES-256-GCM encrypted at rest and revealed only to the verified order owner.
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 flex gap-3.5">
            <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={18} />
            <div>
              <div className="text-sm font-semibold text-amber-900">Region & activation check</div>
              <p className="text-xs text-amber-800 mt-1 leading-5">
                Confirm your platform/account region before buying. Listed for: <strong className="text-amber-900">{product.regions.join(', ')}</strong>. Refunds may be limited for incorrectly purchased region-locked digital goods where law allows.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-white border border-slate-200 p-5">
            <h2 className="font-semibold text-slate-900 text-base flex items-center gap-2">
              <Info size={16} className="text-[#059669]" />
              Activation instructions
            </h2>
            <p className="text-slate-600 mt-2.5 leading-7 text-sm">{product.activationInstructions}</p>
          </div>
        </div>
      </div>
    </div>
  );
}