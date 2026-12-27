import { CartView } from '@/components/cart-view';
import { SetupNotice } from '@/components/setup-notice';
import { listProducts } from '@/lib/catalog';
import { SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import type { Product } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cart' };

export default async function CartPage() {
  let products: Product[] = [];
  let loadError = '';

  if (!isSupabasePublicConfigured()) {
    loadError = SUPABASE_SETUP_HINT;
  } else {
    try {
      products = await listProducts();
    } catch (error) {
      loadError = error instanceof Error ? error.message : 'Could not load the catalog.';
    }
  }

  return (
    <div className="container-shell py-10 md:py-12">
      <div className="mb-8">
        <div className="eyebrow">Your cart</div>
        <h1 className="section-title text-4xl md:text-5xl text-slate-900 mt-2">Shopping cart</h1>
      </div>
      {loadError ? <SetupNotice title="Cart unavailable" hint={loadError} /> : <CartView products={products} />}
    </div>
  );
}
