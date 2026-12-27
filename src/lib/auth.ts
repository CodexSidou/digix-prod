import 'server-only';
import type { UserProfile } from '@/types';
import { isSupabasePublicConfigured } from './config';
import { createClient } from './supabase/server';

export type Role = UserProfile['role'];

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  customer: ['store.view', 'cart.manage', 'orders.own', 'delivery.own', 'support.create'],
  support: ['store.view', 'orders.view', 'delivery.view', 'support.manage', 'refund.request'],
  manager: ['store.view', 'orders.view', 'orders.manage', 'products.manage', 'suppliers.manage', 'refunds.approve', 'audit.view', 'pricing.manage'],
  super_admin: ['*']
};

export function hasPermission(role: Role, permission: string): boolean {
  const perms = ROLE_PERMISSIONS[role] ?? [];
  return perms.includes('*') || perms.includes(permission);
}

export interface SessionPayload {
  uid: string;
  email: string;
  name: string;
  role: Role;
}

const ROLES: Role[] = ['customer', 'support', 'manager', 'super_admin'];

function toRole(value: unknown): Role {
  return typeof value === 'string' && (ROLES as string[]).includes(value) ? (value as Role) : 'customer';
}

/**
 * Reads the current Supabase Auth user and their DIGIX profile role.
 * Returns null when signed out or when Supabase is not configured.
 */
export async function getSession(): Promise<SessionPayload | null> {
  if (!isSupabasePublicConfigured()) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error
    } = await supabase.auth.getUser();
    if (error || !user) return null;

    const { data: profile } = await supabase
      .from('profiles')
      .select('email, display_name, role')
      .eq('id', user.id)
      .maybeSingle();

    const metadataName =
      typeof user.user_metadata?.display_name === 'string' ? user.user_metadata.display_name : '';

    return {
      uid: user.id,
      email: (profile?.email as string | undefined) || user.email || '',
      name: (profile?.display_name as string | undefined) || metadataName || user.email || 'Customer',
      role: toRole(profile?.role)
    };
  } catch {
    return null;
  }
}

export function requireRole(session: SessionPayload | null, ...roles: Role[]): session is SessionPayload {
  return Boolean(session && roles.includes(session.role));
}
