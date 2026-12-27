import Image from 'next/image';
import Link from 'next/link';
import { Zap, ArrowRight } from 'lucide-react';
import { formatMoneySmart } from '@/lib/utils';
import type { Product } from '@/types';
import { PlatformBadge } from './platform-badge';

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const minPrice = Math.min(...product.variants.map((v) => v.retailPriceMinor));
  const currency = product.variants[0]?.currency ?? 'DZD';
  const hasStock = product.variants.some((v) => v.stockCount > 0);
  const hasInstant = product.variants.some((v) => v.deliveryType === 'instant');

  return (
    <Link
      href={`/product/${product.slug}`}
      className="group relative rounded-2xl overflow-hidden bg-white border border-slate-200 card-hover flex flex-col"
    >
      <div className="relative aspect-[4/5] bg-slate-100 overflow-hidden">
        <Image
          src={product.image}
          alt={product.name}
          fill
          priority={priority}
          className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-white/70 via-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />

        <div className="absolute top-3 inset-x-3 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <PlatformBadge platform={product.platform} />
            {product.featured && (
              <span className="chip !bg-sky-50 !border-sky-200 !text-sky-700">Featured</span>
            )}
          </div>
          {!hasStock && (
            <span className="chip !bg-red-50 !border-red-200 !text-red-700">Sold out</span>
          )}
        </div>

        {hasStock && hasInstant && (
          <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 border border-cyan-200 px-2.5 py-1 text-[10px] font-semibold text-cyan-700 shadow-sm backdrop-blur">
            <Zap size={11} className="fill-cyan-600 text-cyan-600" />
            Instant
          </div>
        )}
      </div>

      <div className="p-4 flex flex-col gap-2 flex-1">
        <div className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
          <span>{product.regions.slice(0, 2).join(' · ')}</span>
          {product.variants.length > 1 && (
            <>
              <span>•</span>
              <span>{product.variants.length} options</span>
            </>
          )}
        </div>

        <h3 className="font-semibold text-[15px] text-slate-900 leading-snug line-clamp-1 group-hover:text-[#059669] transition-colors">
          {product.name}
        </h3>
        <p className="text-xs text-slate-600 line-clamp-2 leading-5">{product.description}</p>

        <div className="mt-auto pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">From</div>
            <div className="text-lg font-bold text-slate-900 leading-tight tabular-nums">
              {formatMoneySmart(minPrice, currency)}
            </div>
          </div>
          <span className="inline-flex items-center gap-1 h-8 px-3 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 group-hover:bg-[#059669] group-hover:border-[#059669] group-hover:text-white transition-all">
            View
            <ArrowRight size={13} className="transition-transform group-hover:translate-x-0.5" />
          </span>
        </div>
      </div>
    </Link>
  );
}