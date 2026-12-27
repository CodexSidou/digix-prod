import { NextResponse } from 'next/server';
import { getAppUrl, SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import { createClient } from '@/lib/supabase/server';
import { forgotPasswordSchema } from '@/lib/validation';

export async function POST(request: Request) {
  if (!isSupabasePublicConfigured()) {
    return NextResponse.json({ ok: false, error: SUPABASE_SETUP_HINT }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid request body.' }, { status: 400 });
  }
  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Enter a valid email address.' }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email.trim().toLowerCase(), {
      redirectTo: `${getAppUrl()}/auth/callback?next=/reset-password`
    });
    if (error) console.error('Forgot password error', error);
  } catch (error) {
    console.error('Forgot password error', error);
  }

  // Always return the same response so the endpoint cannot be used to probe accounts.
  return NextResponse.json({
    ok: true,
    message: 'If an account exists for that email, a password reset link has been sent.'
  });
}
