import { NextResponse } from 'next/server';
import { getAppUrl, isSupabasePublicConfigured } from '@/lib/config';
import { createClient } from '@/lib/supabase/server';

function safeNext(value: string | null): string {
  if (!value) return '/account';
  if (!value.startsWith('/') || value.startsWith('//')) return '/account';
  return value;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = safeNext(url.searchParams.get('next'));

  if (!code || !isSupabasePublicConfigured()) {
    return NextResponse.redirect(new URL('/login', getAppUrl()));
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error('Auth callback exchange error', error);
      return NextResponse.redirect(new URL('/login?error=link-expired', getAppUrl()));
    }
  } catch (error) {
    console.error('Auth callback error', error);
    return NextResponse.redirect(new URL('/login?error=link-expired', getAppUrl()));
  }

  return NextResponse.redirect(new URL(next, getAppUrl()));
}
