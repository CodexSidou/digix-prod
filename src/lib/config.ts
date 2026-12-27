export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
}

export function isSupabasePublicConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function isSupabaseAdminConfigured(): boolean {
  return isSupabasePublicConfigured() && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isEncryptionConfigured(): boolean {
  const key = process.env.APP_ENCRYPTION_KEY;
  return Boolean(key && key.length >= 32);
}

export const SUPABASE_SETUP_HINT =
  'Database access is not configured. Set NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY in .env.local, then apply supabase/migrations/0001_init.sql and 0002_catalog_seed.sql in your Supabase project.';

export const ENCRYPTION_SETUP_HINT =
  'Delivery key encryption is not configured. Set APP_ENCRYPTION_KEY to a random secret of at least 32 characters in .env.local.';

export function getSupportEmail(): string {
  return (process.env.NEXT_PUBLIC_SUPPORT_EMAIL || '').trim();
}
