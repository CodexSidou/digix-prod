import { NextResponse } from 'next/server';
import { getSession, hasPermission } from '@/lib/auth';
import { createSupportTicket } from '@/lib/support';
import { supportTicketSchema } from '@/lib/validation';

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: 'Please sign in.' }, { status: 401 });
  if (!hasPermission(session.role, 'support.create')) {
    return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }
  const parsed = supportTicketSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Enter a subject and a message of at least 10 characters.' },
      { status: 400 }
    );
  }

  try {
    const result = await createSupportTicket({
      userId: session.uid,
      subject: parsed.data.subject,
      message: parsed.data.message,
      orderReference: parsed.data.orderReference
    });
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true, ticket: result.ticket });
  } catch (error) {
    console.error('Support ticket error', error);
    return NextResponse.json({ ok: false, error: 'Could not create the support ticket.' }, { status: 500 });
  }
}
