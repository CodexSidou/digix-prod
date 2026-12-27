import { NextResponse } from 'next/server';
import { processChargilyWebhook } from '@/lib/order-service';

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get('signature') ?? '';
  if (!signature) {
    return NextResponse.json({ ok: false, error: 'Missing webhook signature.' }, { status: 401 });
  }

  try {
    const result = await processChargilyWebhook(raw, signature);
    return NextResponse.json(
      { ok: result.ok, duplicate: result.duplicate ?? false, error: result.error },
      { status: result.status }
    );
  } catch (error) {
    console.error('Webhook error', error);
    return NextResponse.json({ ok: false, error: 'Unexpected error while processing webhook.' }, { status: 500 });
  }
}
