import { NextResponse } from 'next/server';
import { getSession, hasPermission } from '@/lib/auth';
import { fulfillOrderManually } from '@/lib/order-service';
import { fulfillOrderSchema } from '@/lib/validation';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });
  if (!hasPermission(session.role, 'orders.manage')) {
    return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
  }

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }
  const parsed = fulfillOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Enter the delivered key (at least 4 characters).', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const result = await fulfillOrderManually({
      orderId: id,
      secret: parsed.data.secret,
      supplierReference: parsed.data.supplierReference,
      actor: { id: session.uid, email: session.email }
    });
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true, order: result.order });
  } catch (error) {
    console.error('Fulfillment error', error);
    return NextResponse.json({ ok: false, error: 'Could not record the fulfillment.' }, { status: 500 });
  }
}
