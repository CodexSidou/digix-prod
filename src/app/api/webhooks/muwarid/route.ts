import { NextResponse } from 'next/server';
import { getMuwaridWebhookSecret, verifyMuwaridSignature } from '@/lib/muwarid';
import { logError } from '@/lib/log';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  if (!getMuwaridWebhookSecret()) {
    return NextResponse.json({ ok: false, error: 'Webhook secret not configured.' }, { status: 503 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-muwarid-signature-v2');
  const timestamp =
    req.headers.get('x-muwarid-timestamp') ||
    req.headers.get('x-timestamp');

  if (!verifyMuwaridSignature(rawBody, timestamp, signature)) {
    return NextResponse.json({ ok: false, error: 'Invalid signature.' }, { status: 401 });
  }

  try {
    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    const eventType = String(payload.event ?? payload.type ?? 'unknown');
    console.info(`[muwarid-webhook] received event=${eventType}`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    logError('muwarid-webhook.parse', error);
    return NextResponse.json({ ok: false, error: 'Invalid JSON payload.' }, { status: 400 });
  }
}
