import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { revealOrderSecret } from '@/lib/order-service';

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Please sign in.' }, { status: 401 });
  }
  const { id } = await params;
  const result = await revealOrderSecret(id, { uid: session.uid, email: session.email, role: session.role });
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, secret: result.secret });
}
