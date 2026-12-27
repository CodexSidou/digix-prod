import { NextResponse } from 'next/server';
import { getSession, hasPermission } from '@/lib/auth';
import { getSettings, updateSettings } from '@/lib/order-service';
import { automationSettingsSchema } from '@/lib/validation';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });
  if (!hasPermission(session.role, 'pricing.manage')) {
    return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
  }
  return NextResponse.json({ ok: true, settings: await getSettings() });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ ok: false, error: 'Not authenticated.' }, { status: 401 });
  if (!hasPermission(session.role, 'pricing.manage')) {
    return NextResponse.json({ ok: false, error: 'Not authorized.' }, { status: 403 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }
  const parsed = automationSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Invalid settings.', issues: parsed.error.issues }, { status: 400 });
  }
  try {
    const settings = await updateSettings(parsed.data, { id: session.uid, email: session.email });
    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    console.error('Settings update error', error);
    return NextResponse.json({ ok: false, error: 'Could not save settings.' }, { status: 500 });
  }
}
