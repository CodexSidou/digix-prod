import { NextResponse } from 'next/server';
import { getSession, hasPermission } from '@/lib/auth';
import { createCheckoutOrder } from '@/lib/order-service';
import { checkoutSchema } from '@/lib/validation';

const rateBuckets = new Map<string, { count: number; reset: number }>();

function rateLimit(key: string, limit = 10, windowMs = 60_000): boolean {
  const now = Date.now();
  const b = rateBuckets.get(key);
  if (!b || b.reset < now) {
    rateBuckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count += 1;
  return true;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Please sign in to complete your order.' }, { status: 401 });
  }
  if (!hasPermission(session.role, 'orders.own')) {
    return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
  }
  if (!rateLimit(`checkout:${session.uid}`, 10, 60_000)) {
    return NextResponse.json({ ok: false, error: 'Too many requests. Please try again shortly.' }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }
  const parsed = checkoutSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid order details.', issues: parsed.error.issues }, { status: 400 });
  }

  try {
    const result = await createCheckoutOrder({
      userId: session.uid,
      userEmail: session.email,
      items: parsed.data.items,
      idempotencyKey: parsed.data.idempotencyKey,
      region: parsed.data.region
    });
    if (!result.ok) {
      return NextResponse.json(
        { ok: false, error: result.error, code: result.code },
        { status: result.status ?? 400 }
      );
    }
    return NextResponse.json({
      ok: true,
      order: result.order,
      checkoutUrl: result.checkoutUrl ?? null,
      requiresPayment: Boolean(result.checkoutUrl)
    });
  } catch (error) {
    console.error('Checkout error', error);
    return NextResponse.json({ ok: false, error: 'Unexpected error while creating order.' }, { status: 500 });
  }
}
