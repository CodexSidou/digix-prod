import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import { createClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validation';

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
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'Enter a valid email and password.' }, { status: 400 });
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email.trim().toLowerCase(),
      password: parsed.data.password
    });
    if (error || !data.user) {
      return NextResponse.json({ ok: false, error: 'Invalid email or password.' }, { status: 401 });
    }
    const session = await getSession();
    if (!session) {
      return NextResponse.json(
        { ok: false, error: 'Signed in, but your profile could not be loaded. Please try again.' },
        { status: 500 }
      );
    }
    return NextResponse.json({ ok: true, role: session.role, name: session.name });
  } catch (error) {
    console.error('Login error', error);
    return NextResponse.json({ ok: false, error: 'Could not sign in right now. Please try again.' }, { status: 500 });
  }
}
