import { NextResponse } from 'next/server';
import { getSession, hasPermission } from '@/lib/auth';
import { approveRefund, reconcileOrder, requestRefund } from '@/lib/order-service';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });
  const { id } = await params;

  let body: { action?: string };
  try {
    body = (await request.json()) as { action?: string };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid body.' }, { status: 400 });
  }

  const actor = { id: session.uid, email: session.email };

  if (body.action === 'reconcile') {
    if (!hasPermission(session.role, 'orders.manage')) {
      return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
    }
    const r = await reconcileOrder(id, actor);
    if (!r.ok) return NextResponse.json({ ok: false, error: r.error }, { status: 400 });
    return NextResponse.json({ ok: true, status: r.status });
  }
  if (body.action === 'request') {
    if (!hasPermission(session.role, 'refund.request')) {
      return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
    }
    const r = await requestRefund(id, actor);
    if (!r.ok) return NextResponse.json({ ok: false, error: r.error }, { status: 400 });
    return NextResponse.json({ ok: true });
  }
  if (body.action === 'approve') {
    if (!hasPermission(session.role, 'refunds.approve')) {
      return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
    }
    const r = await approveRefund(id, actor);
    if (!r.ok) return NextResponse.json({ ok: false, error: r.error }, { status: 400 });
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ ok: false, error: 'Unknown action.' }, { status: 400 });
}
