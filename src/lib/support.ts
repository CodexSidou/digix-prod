import 'server-only';
import type { SupportTicket } from '@/types';
import { SUPABASE_SETUP_HINT } from './config';
import { logError } from './log';
import { getAdminClient } from './supabase/admin';

interface TicketRow {
  id: string;
  user_id: string;
  order_id: string | null;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

interface InsertTicketInput {
  userId: string;
  subject: string;
  message: string;
  orderReference?: string;
}

export type CreateTicketResult =
  | { ok: true; ticket: SupportTicket }
  | { ok: false; error: string; status: number };

function toTicket(row: TicketRow): SupportTicket {
  return {
    id: row.id,
    userId: row.user_id,
    orderId: row.order_id ?? undefined,
    subject: row.subject,
    message: row.message,
    status: (row.status as SupportTicket['status']) ?? 'open',
    createdAt: row.created_at
  };
}

export async function createSupportTicket(input: InsertTicketInput): Promise<CreateTicketResult> {
  const supabase = getAdminClient();
  if (!supabase) return { ok: false, error: SUPABASE_SETUP_HINT, status: 503 };

  let orderId: string | null = null;
  const reference = input.orderReference?.trim();
  if (reference) {
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id')
      .eq('reference', reference)
      .eq('user_id', input.userId)
      .maybeSingle();
    if (orderError) {
      logError('createSupportTicket.order', orderError);
      return { ok: false, error: 'Could not look up the order reference.', status: 500 };
    }
    if (!order) {
      return { ok: false, error: 'No order with that reference exists on your account.', status: 404 };
    }
    orderId = order.id as string;
  }

  const { data, error } = await supabase
    .from('support_tickets')
    .insert({
      user_id: input.userId,
      order_id: orderId,
      subject: input.subject.trim(),
      message: input.message.trim(),
      status: 'open'
    })
    .select('id, user_id, order_id, subject, message, status, created_at')
    .single();

  if (error || !data) {
    logError('createSupportTicket.insert', error);
    return { ok: false, error: 'Could not create the support ticket.', status: 500 };
  }
  return { ok: true, ticket: toTicket(data as TicketRow) };
}

export async function listTicketsForUser(userId: string): Promise<SupportTicket[]> {
  const supabase = getAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('support_tickets')
    .select('id, user_id, order_id, subject, message, status, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) {
    logError('listTicketsForUser', error);
    return [];
  }
  return ((data ?? []) as TicketRow[]).map(toTicket);
}
