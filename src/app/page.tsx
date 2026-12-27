import Link from 'next/link';
import {
  ArrowRight,
  ShieldCheck,
  Zap,
  Globe,
  BadgeCheck,
  Lock,
  Sparkles,
  Gamepad2,
  Gift,
  Monitor,
  Smartphone,
  CreditCard,
  CheckCircle2,
  Layers,
  KeyRound
} from 'lucide-react';
import type { Category, Product } from '@/types';
import { ProductCard } from '@/components/product-card';
import { SetupNotice } from '@/components/setup-notice';
import { listCategories, listProducts } from '@/lib/catalog';
import { SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import { getLocale } from '@/lib/locale';
import { getMessages } from '@/lib/messages';

export const dynamic = 'force-dynamic';

const perkIcons = [Zap, ShieldCheck, Globe, BadgeCheck];

function categoryIcon(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes('steam') || s.includes('gift') || s.includes('card')) return Gift;
  if (s.includes('pc')) return Monitor;
  if (s.includes('mobile')) return Smartphone;
  if (s.includes('top') || s.includes('credit')) return CreditCard;
  return Gamepad2;
}

const categoryAccent = [
  'from-violet-500/20 to-indigo-500/10 text-violet-300 border-violet-400/25',
  'from-blue-500/20 to-cyan-500/10 text-sky-300 border-sky-400/25',
  'from-emerald-500/20 to-teal-500/10 text-emerald-300 border-emerald-400/25',
  'from-fuchsia-500/20 to-violet-500/10 text-fuchsia-300 border-fuchsia-400/25',
  'from-amber-500/20 to-orange-500/10 text-amber-300 border-amber-400/25'
];

async function loadHomeCatalog(): Promise<{ categories: Category[]; products: Product[]; error: string }> {
  if (!isSupabasePublicConfigured()) {
    return { categories: [], products: [], error: SUPABASE_SETUP_HINT };
  }
  try {
    const [categories, products] = await Promise.all([listCategories(), listProducts()]);
    return { categories, products, error: '' };
  } catch (error) {
    return {
      categories: [],
      products: [],
      error: error instanceof Error ? error.message : 'Could not load the catalog.'
    };
  }
}

export default async function HomePage() {
  const locale = await getLocale();
  const t = getMessages(locale);
  const { categories, products, error } = await loadHomeCatalog();
  const featured = products.filter((p) => p.featured).slice(0, 4);

  return (
    <div className="relative">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_60%_at_25%_15%,_rgba(124,58,237,0.28),_transparent_60%),radial-gradient(ellipse_60%_50%_at_85%_80%,_rgba(56,189,248,0.16),_transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-60" />

        <div className="container-shell relative py-16 md:py-24 lg:py-28 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <div className="chip mb-6">
              <Sparkles size={13} className="text-[#c4b5fd]" />
              {t.home.badge}
            </div>

            <h1 className="section-title text-[3.4rem] sm:text-6xl lg:text-[5rem] text-white tracking-tight">
              {t.home.heroLine1}{' '}
              <span className="text-gradient">{t.home.heroLine2}</span>{' '}
              {t.home.heroLine3}
            </h1>

            <p className="mt-6 text-base sm:text-lg text-[#94a3b8] max-w-xl leading-7">
              {t.home.heroDesc}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link href="/store" className="btn-primary !px-6 !py-3.5">
                {t.home.explore}
                <ArrowRight size={18} />
              </Link>
              <Link href="/categories/steam-gift-cards" className="btn-secondary !px-6 !py-3.5">
                <Gift size={17} className="text-[#a78bfa]" />
                {t.home.steamCards}
              </Link>
            </div>

            <div className="mt-10 pt-8 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl">
              <div className="flex items-center gap-2.5 text-sm text-[#cbd5e1]">
                <span className="h-8 w-8 rounded-lg bg-violet-500/15 border border-violet-400/20 grid place-items-center text-[#c4b5fd] shrink-0">
                  <Lock size={15} />
                </span>
                <span className="font-medium">{t.home.encryptedDelivery}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[#cbd5e1]">
                <span className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-400/20 grid place-items-center text-emerald-300 shrink-0">
                  <ShieldCheck size={15} />
                </span>
                <span className="font-medium">{t.home.chargilyCheckout}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-[#cbd5e1]">
                <span className="h-8 w-8 rounded-lg bg-sky-500/15 border border-sky-400/20 grid place-items-center text-sky-300 shrink-0">
                  <Globe size={15} />
                </span>
                <span className="font-medium">{t.home.regionAware}</span>
              </div>
            </div>
          </div>

          {/* SmartBuy Showcase Card */}
          <div className="lg:col-span-5 relative">
            <div className="pointer-events-none absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-[#7c3aed]/20 via-transparent to-[#38bdf8]/20 blur-2xl" />
            <div className="relative rounded-3xl bg-[#0d111c]/95 neon-border p-6 md:p-7 backdrop-blur-xl">
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/[0.07]">
                <div>
                  <div className="eyebrow">{t.home.smartbuy}</div>
                  <p className="font-display text-2xl font-bold text-white mt-1.5">{t.home.bestOffer}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/25 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  {t.home.orderEngine}
                </span>
              </div>

              <div className="mt-5 space-y-2.5">
                {[
                  { label: t.home.regionCheck, value: t.home.regionCheckValue },
                  { label: t.home.fulfilment, value: t.home.fulfilmentValue },
                  { label: t.home.marginGuard, value: t.home.marginGuardValue },
                  { label: t.home.autoPurchase, value: t.home.autoPurchaseValue }
                ].map((r) => (
                  <div
                    key={r.label}
                    className="flex items-center justify-between gap-3 rounded-xl bg-[#070910]/80 border border-white/[0.06] px-4 py-3"
                  >
                    <span className="flex items-center gap-2 text-sm text-[#94a3b8]">
                      <CheckCircle2 size={15} className="text-[#818cf8] shrink-0" />
                      {r.label}
                    </span>
                    <span className="text-xs font-semibold text-emerald-300 text-end">{r.value}</span>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl bg-gradient-to-r from-[#7c3aed]/15 via-[#4f46e5]/15 to-[#0ea5e9]/15 border border-white/[0.08] p-4">
                <p className="text-xs leading-5 text-[#cbd5e1]">{t.home.engineDesc}</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CATALOG */}
      {error ? (
        <section className="container-shell py-12">
          <SetupNotice title={t.home.catalogUnavailable} hint={error} />
        </section>
      ) : (
        <>
          {/* CATEGORIES */}
          <section className="container-shell py-16 md:py-20">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <div className="eyebrow">{t.home.shopByCategory}</div>
                <h2 className="section-title text-3xl md:text-4xl text-white mt-2">{t.home.pickPlatform}</h2>
              </div>
              <Link href="/store" className="text-sm font-semibold text-[#a78bfa] hover:text-white transition-colors hidden sm:inline-flex items-center gap-1">
                {t.home.viewAll}
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
              {categories.map((c, idx) => {
                const Icon = categoryIcon(c.slug);
                const accent = categoryAccent[idx % categoryAccent.length];
                return (
                  <Link
                    key={c.id}
                    href={`/categories/${c.slug}`}
                    className="group rounded-2xl bg-[#0d111c] border border-white/[0.08] p-5 card-hover flex flex-col"
                  >
                    <div className={`h-11 w-11 rounded-xl bg-gradient-to-br border grid place-items-center mb-4 transition-transform duration-200 group-hover:scale-105 ${accent}`}>
                      <Icon size={20} />
                    </div>
                    <h3 className="font-semibold text-white group-hover:text-[#c4b5fd] transition-colors">{c.name}</h3>
                    <p className="text-xs text-[#64748b] mt-1.5 leading-5 line-clamp-2">{c.description}</p>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* FEATURED */}
          <section className="container-shell pb-16 md:pb-20">
            <div className="flex items-end justify-between gap-4 mb-8">
              <div>
                <div className="eyebrow">{t.home.featured}</div>
                <h2 className="section-title text-3xl md:text-4xl text-white mt-2">{t.home.readyToUnlock}</h2>
              </div>
              <Link href="/store" className="text-sm font-semibold text-[#a78bfa] hover:text-white transition-colors">
                {t.home.viewAll}
              </Link>
            </div>

            {featured.length === 0 ? (
              <div className="surface-card rounded-2xl p-10 text-center text-[#94a3b8]">
                {t.home.noFeatured}{' '}
                <Link href="/store" className="text-[#a78bfa] hover:text-white font-medium underline underline-offset-4">
                  {t.home.storeLink}
                </Link>
                .
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
                {featured.map((p, idx) => (
                  <ProductCard key={p.id} product={p} priority={idx === 0} />
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* HOW IT WORKS */}
      <section className="border-y border-white/[0.06] bg-[#0a0d16]/70">
        <div className="container-shell py-16 md:py-20">
          <div className="max-w-xl mb-10">
            <div className="eyebrow">How it works</div>
            <h2 className="section-title text-3xl md:text-4xl text-white mt-2">From cart to key in three steps</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              { step: '01', icon: Layers, title: 'Pick product & region', desc: 'Choose your game key, gift card, or top-up and match the region label to your platform account.' },
              { step: '02', icon: CreditCard, title: 'Pay securely in DZD', desc: 'Complete checkout through Chargily Pay using CIB or Edahabia. Verified automatically by signed webhook.' },
              { step: '03', icon: KeyRound, title: 'Unlock in your library', desc: 'Your key is encrypted at rest and delivered directly to your DIGIX library with full audit protection.' }
            ].map((item) => (
              <div key={item.step} className="relative rounded-2xl bg-[#0d111c] border border-white/[0.07] p-6">
                <div className="flex items-center justify-between mb-5">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-[#7c3aed]/25 to-[#2563eb]/20 border border-[#a78bfa]/25 grid place-items-center text-[#c4b5fd]">
                    <item.icon size={19} />
                  </div>
                  <span className="font-display text-3xl font-bold text-white/[0.08]">{item.step}</span>
                </div>
                <h3 className="font-semibold text-white text-lg">{item.title}</h3>
                <p className="text-sm text-[#94a3b8] mt-2 leading-6">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PERKS */}
      <section className="container-shell py-16 md:py-20">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {t.home.perks.map((p, i) => {
            const Icon = perkIcons[i] ?? Zap;
            return (
              <div key={p.title} className="rounded-2xl bg-[#0d111c]/80 border border-white/[0.06] p-6">
                <div className="h-10 w-10 rounded-xl bg-white/[0.04] border border-white/[0.08] grid place-items-center text-[#a78bfa] mb-4">
                  <Icon size={19} />
                </div>
                <h3 className="font-semibold text-white text-base">{p.title}</h3>
                <p className="text-sm text-[#94a3b8] mt-2 leading-6">{p.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA BANNER */}
      <section className="container-shell pb-4">
        <div className="relative overflow-hidden rounded-3xl border border-[#8b5cf6]/25 bg-gradient-to-br from-[#121629] via-[#0d111c] to-[#0b1324] p-8 md:p-12 lg:p-14">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#7c3aed]/25 blur-3xl" />
          <div className="pointer-events-none absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-[#2563eb]/20 blur-3xl" />
          <div className="relative flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="eyebrow mb-3">Ready to play</div>
              <h2 className="section-title text-3xl md:text-5xl text-white">{t.home.trustTitle}</h2>
              <p className="text-[#94a3b8] mt-3 leading-7">{t.home.trustDesc}</p>
            </div>
            <Link href="/store" className="btn-primary !px-7 !py-3.5 shrink-0">
              {t.home.startShopping}
              <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
