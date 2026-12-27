import { NextResponse } from 'next/server';
import { isSupabasePublicConfigured } from '@/lib/config';
import { createClient } from '@/lib/supabase/server';

export async function POST() {
  if (isSupabasePublicConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Logout error', error);
    }
  }
  return NextResponse.json({ ok: true });
}
