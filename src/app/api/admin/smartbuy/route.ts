import { NextResponse } from 'next/server';
import { getSession, hasPermission } from '@/lib/auth';
import { getVariantsByIds, listOffers, listSuppliers } from '@/lib/catalog';
import { getSettings } from '@/lib/order-service';
import { selectBestOffer } from '@/lib/smartbuy';
import type { Region } from '@/types';

const REGIONS: Region[] = ['GLOBAL', 'EU', 'US', 'MENA', 'DZ'];

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });
  if (!hasPermission(session.role, 'pricing.manage')) {
    return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
  }

  let body: { variantId?: unknown; region?: unknown };
  try {
    body = (await request.json()) as { variantId?: unknown; region?: unknown };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }
  const variantId = typeof body.variantId === 'string' ? body.variantId : '';
  const region = typeof body.region === 'string' && (REGIONS as string[]).includes(body.region)
    ? (body.region as Region)
    : null;
  if (!variantId || !region) {
    return NextResponse.json({ ok: false, error: 'variantId and a valid region are required.' }, { status: 400 });
  }

  try {
    const found = await getVariantsByIds([variantId]);
    const resolved = found.get(variantId);
    if (!resolved) return NextResponse.json({ ok: false, error: 'Variant not found.' }, { status: 404 });

    const [offers, suppliers, settings] = await Promise.all([listOffers(), listSuppliers(), getSettings()]);
    const decision = selectBestOffer({
      retailMinor: resolved.variant.retailPriceMinor,
      currency: resolved.variant.currency,
      region,
      offers: offers.filter((offer) => offer.variantId === resolved.variant.id),
      suppliers,
      minMarginPercent: settings.minProfitMarginPercent,
      autoPurchaseEnabled: settings.autoPurchaseEnabled,
      maxOrderAmountMinor: settings.maxOrderAmountMinor
    });
    return NextResponse.json({ ok: true, decision, settings });
  } catch (error) {
    console.error('SmartBuy error', error);
    return NextResponse.json({ ok: false, error: 'Could not evaluate supplier offers.' }, { status: 500 });
  }
}
