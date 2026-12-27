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
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-[#64748b] mb-6" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-white transition-colors">Home</Link>
        <ChevronRight size={13} />
        <Link href="/store" className="hover:text-white transition-colors">Store</Link>
        {category && (
          <>
            <ChevronRight size={13} />
            <Link href={`/categories/${category.slug}`} className="hover:text-white transition-colors">{category.name}</Link>
          </>
        )}
        <ChevronRight size={13} />
        <span className="text-[#cbd5e1]">{product.name}</span>
      </nav>

      <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5 lg:sticky lg:top-24">
          <div className="relative rounded-3xl overflow-hidden bg-[#0d111c] neon-border">
            <div className="relative aspect-[4/5] bg-[#121726]">
              <Image
                src={product.image}
                alt={product.name}
                fill
                className="object-cover"
                priority
                sizes="(max-width: 1024px) 100vw, 42vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#070910]/70 via-transparent to-transparent" />
              <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                <PlatformBadge platform={product.platform} />
                {hasInstant && (
                  <span className="chip !bg-cyan-500/20 !border-cyan-400/35 !text-cyan-100">
                    <Zap size={11} className="fill-cyan-300 text-cyan-300" />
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
            {category && <span className="chip !bg-white/[0.05] !border-white/[0.1] !text-[#cbd5e1]">{category.name}</span>}
            {product.regions.map((r) => (
              <span key={r} className="chip !bg-blue-500/15 !border-blue-400/25 !text-blue-200">
                <Globe size={11} />
                {r}
              </span>
            ))}
          </div>

          <h1 className="section-title text-4xl md:text-5xl text-white">{product.name}</h1>
          <p className="text-[#94a3b8] mt-4 leading-7 text-base md:text-lg">{product.description}</p>

          <div className="mt-7 surface-card rounded-3xl p-6">
            <AddToCart product={product} />
          </div>

          <div className="mt-6 grid sm:grid-cols-2 gap-4">
            <div className="rounded-2xl bg-[#0d111c] border border-white/[0.07] p-4 flex gap-3.5">
              <div className="h-9 w-9 rounded-xl bg-violet-500/15 border border-violet-400/25 grid place-items-center text-[#c4b5fd] shrink-0">
                <Zap size={17} />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">Delivery</div>
                <div className="text-xs text-[#94a3b8] mt-1 leading-5">
                  {hasInstant
                    ? 'Instant delivery for eligible variants after verified payment; other variants are fulfilled manually.'
                    : 'Manual fulfilment after verified payment — our team purchases the item and attaches your key to your order.'}
                </div>
              </div>
            </div>
            <div className="rounded-2xl bg-[#0d111c] border border-white/[0.07] p-4 flex gap-3.5">
              <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-400/25 grid place-items-center text-emerald-300 shrink-0">
                <ShieldCheck size={17} />
              </div>
              <div>
                <div className="text-sm font-semibold text-white">Secure delivery</div>
                <div className="text-xs text-[#94a3b8] mt-1 leading-5">
                  AES-256-GCM encrypted at rest and revealed only to the verified order owner.
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-amber-400/25 bg-amber-500/[0.06] p-4 flex gap-3.5">
            <AlertTriangle className="text-amber-300 shrink-0 mt-0.5" size={18} />
            <div>
              <div className="text-sm font-semibold text-amber-100">Region & activation check</div>
              <p className="text-xs text-amber-100/80 mt-1 leading-5">
                Confirm your platform/account region before buying. Listed for: <strong className="text-amber-100">{product.regions.join(', ')}</strong>. Refunds may be limited for incorrectly purchased region-locked digital goods where law allows.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-2xl bg-[#0d111c] border border-white/[0.07] p-5">
            <h2 className="font-semibold text-white text-base flex items-center gap-2">
              <Info size={16} className="text-[#a78bfa]" />
              Activation instructions
            </h2>
            <p className="text-[#94a3b8] mt-2.5 leading-7 text-sm">{product.activationInstructions}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
