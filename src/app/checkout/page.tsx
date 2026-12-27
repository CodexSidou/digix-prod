import { getSession } from '@/lib/auth';
import { CheckoutForm } from '@/components/checkout-form';
import { SetupNotice } from '@/components/setup-notice';
import { listProducts } from '@/lib/catalog';
import { PAYMENT_SETUP_HINT, getChargilyConfig } from '@/lib/chargily';
import { SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import type { Product } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Checkout' };

export default async function CheckoutPage() {
  const session = await getSession();
  const paymentSetupHint = getChargilyConfig() ? null : PAYMENT_SETUP_HINT;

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
        <div className="eyebrow">Secure checkout</div>
        <h1 className="section-title text-4xl md:text-5xl text-slate-900 mt-2">Checkout</h1>
        <p className="text-slate-500 mt-2">Pay in Algerian dinars (DZD) with Chargily Pay. Orders are confirmed by a signed payment notification.</p>
      </div>
      {loadError ? (
        <SetupNotice title="Checkout unavailable" hint={loadError} />
      ) : (
        <CheckoutForm
          products={products}
          signedInAs={session ? `${session.name} (${session.email})` : null}
          paymentSetupHint={paymentSetupHint}
        />
      )}
    </div>
  );
}
