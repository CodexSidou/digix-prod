import { NextResponse } from 'next/server';
import { getAppUrl, SUPABASE_SETUP_HINT, isSupabasePublicConfigured } from '@/lib/config';
import { getAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { registerSchema } from '@/lib/validation';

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
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: 'Enter a name, valid email, and a password of at least 8 characters.' },
      { status: 400 }
    );
  }

  const email = parsed.data.email.trim().toLowerCase();
  const name = parsed.data.name.trim();

  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password: parsed.data.password,
      options: {
        data: { display_name: name },
        emailRedirectTo: `${getAppUrl()}/auth/callback?next=/account`
      }
    });

    if (error) {
      const message = error.message.toLowerCase();
      if (message.includes('already registered') || message.includes('already been registered')) {
        return NextResponse.json({ ok: false, error: 'An account with this email already exists.' }, { status: 409 });
      }
      return NextResponse.json({ ok: false, error: error.message || 'Could not create the account.' }, { status: 400 });
    }

    if (data.user) {
      // The database trigger normally creates the profile; upsert here as a safety net.
      const admin = getAdminClient();
      if (admin) {
        const { error: profileError } = await admin.from('profiles').upsert(
          { id: data.user.id, email, display_name: name, role: 'customer' },
          { onConflict: 'id', ignoreDuplicates: true }
        );
        if (profileError) console.error('Register profile upsert error', profileError);
      }
    }

    if (data.session) {
      return NextResponse.json({ ok: true, requiresEmailConfirmation: false, role: 'customer' });
    }
    return NextResponse.json({
      ok: true,
      requiresEmailConfirmation: true,
      message: 'Account created. Check your email for a confirmation link, then sign in.'
    });
  } catch (error) {
    console.error('Register error', error);
    return NextResponse.json({ ok: false, error: 'Could not create the account right now.' }, { status: 500 });
  }
}
