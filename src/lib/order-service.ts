import 'server-only';
import crypto from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AuditLog,
  Currency,
  DeliveryRecord,
  Order,
  OrderItem,
  OrderStatus,
  PaymentStatus,
  Region,
  SupplierOffer
} from '@/types';
import { hasPermission, type Role } from './auth';
import { getVariantsByIds, listOffers, listSuppliers } from './catalog';
import { PAYMENT_SETUP_HINT, createChargilyCheckout, getChargilyConfig, getChargilyCheckout } from './chargily';
import { toChargilyAmount, validateOrderLines, type ResolvedCheckoutLine } from './checkout-rules';
import { ENCRYPTION_SETUP_HINT, SUPABASE_SETUP_HINT, getAppUrl, isEncryptionConfigured } from './config';
import { decryptSecret, encryptSecret, maskKey, verifyWebhookSignature } from './delivery';
import { logError } from './log';
import { selectBestOffer } from './smartbuy';
import { getAdminClient } from './supabase/admin';
import { supplierManager } from './supplier-adapters';

export interface AutomationSettings {
  autoPurchaseEnabled: boolean;
  emergencyStop: boolean;
  minProfitMarginPercent: number;
  maxOrderAmountMinor: number;
  dailyPurchasingLimitMinor: number;
  defaultCurrency: Currency;
}

export const DEFAULT_SETTINGS: AutomationSettings = {
  autoPurchaseEnabled: false,
  emergencyStop: false,
  minProfitMarginPercent: 8,
  maxOrderAmountMinor: 5_000_000,
  dailyPurchasingLimitMinor: 50_000_000,
  defaultCurrency: 'DZD'
};

export interface AuditActor {
  id: string | null;
  email: string;
}

const WEBHOOK_ACTOR: AuditActor = { id: null, email: 'payment-webhook' };
const FULFILLMENT_ACTOR: AuditActor = { id: null, email: 'fulfillment' };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ORDER_SELECT = '*, order_items(*), order_status_history(*), deliveries(*)';
const REFUNDABLE_STATUSES: OrderStatus[] = [
  'PAID',
  'FULFILLED',
  'DELIVERED',
  'FULFILLMENT_PENDING',
  'PURCHASE_FAILED',
  'MANUAL_REVIEW'
];
const FULFILLABLE_STATUSES: OrderStatus[] = [
  'PAID',
  'SUPPLIER_CHECK',
  'PURCHASING',
  'PURCHASE_FAILED',
  'FULFILLMENT_PENDING',
  'MANUAL_REVIEW'
];

interface OrderItemRow {
  id: string;
  order_id: string;
  product_id: string;
  variant_id: string;
  product_name: string;
  variant_label: string;
  quantity: number;
  unit_price_minor: number | string;
  currency: string;
  region: string;
}

interface HistoryRow {
  status: string;
  created_at: string;
  note: string | null;
}

interface DeliveryRow {
  id: string;
  order_id: string;
  delivered_at: string | null;
  reveal_count: number;
  max_reveals: number;
  masked_preview: string;
}

interface OrderRow {
  id: string;
  reference: string;
  user_id: string;
  status: string;
  currency: string;
  subtotal_minor: number | string;
  fees_minor: number | string;
  total_minor: number | string;
  payment_provider: string;
  payment_status: string;
  idempotency_key: string;
  created_at: string;
  updated_at: string;
  supplier_transaction_ref: string | null;
  order_items?: OrderItemRow[] | null;
  order_status_history?: HistoryRow[] | null;
  deliveries?: DeliveryRow[] | null;
}

interface PaymentRow {
  id: string;
  order_id: string;
  provider_reference: string | null;
  provider_checkout_url: string | null;
  status: string;
  amount_minor: number | string;
  currency: string;
}

interface AuditRow {
  id: number | string;
  actor_id: string | null;
  actor_email: string;
  action: string;
  resource_type: string;
  resource_id: string;
  detail: string;
  created_at: string;
}

interface TransactionRow {
  id: string;
  order_id: string;
  user_id: string | null;
  type: string;
  amount_minor: number | string;
  currency: string;
  reference: string | null;
  created_at: string;
}

export interface TransactionRecord {
  id: string;
  orderId: string;
  userId: string | null;
  type: string;
  amountMinor: number;
  currency: Currency;
  reference: string;
  createdAt: string;
}

function mapOrder(row: OrderRow): Order {
  const items: OrderItem[] = (row.order_items ?? []).map((item) => ({
    id: item.id,
    orderId: item.order_id,
    productId: item.product_id,
    variantId: item.variant_id,
    productName: item.product_name,
    variantLabel: item.variant_label,
    quantity: item.quantity,
    unitPriceMinor: Number(item.unit_price_minor),
    currency: item.currency as Currency,
    region: item.region as Region
  }));

  const statusHistory = [...(row.order_status_history ?? [])]
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((entry) => ({
      status: entry.status as OrderStatus,
      at: entry.created_at,
      note: entry.note ?? ''
    }));

  const deliveryRow = (row.deliveries ?? [])[0];
  const delivery: DeliveryRecord | undefined = deliveryRow
    ? {
        id: deliveryRow.id,
        orderId: deliveryRow.order_id,
        deliveredAt: deliveryRow.delivered_at ?? row.updated_at,
        revealCount: Number(deliveryRow.reveal_count),
        maxReveals: Number(deliveryRow.max_reveals),
        maskedPreview: deliveryRow.masked_preview
      }
    : undefined;

  return {
    id: row.id,
    reference: row.reference,
    userId: row.user_id,
    status: row.status as OrderStatus,
    currency: row.currency as Currency,
    subtotalMinor: Number(row.subtotal_minor),
    feesMinor: Number(row.fees_minor),
    totalMinor: Number(row.total_minor),
    paymentProvider: 'chargily',
    paymentStatus: row.payment_status as PaymentStatus,
    idempotencyKey: row.idempotency_key,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items,
    statusHistory,
    supplierTransactionRef: row.supplier_transaction_ref ?? undefined,
    delivery
  };
}

export function parseAutomationSettings(value: unknown): AutomationSettings {
  if (!value || typeof value !== 'object') return { ...DEFAULT_SETTINGS };
  const record = value as Record<string, unknown>;
  const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
  const rawCurrency = record.default_currency;
  const defaultCurrency: Currency =
    rawCurrency === 'EUR' || rawCurrency === 'USD' || rawCurrency === 'DZD'
      ? rawCurrency
      : DEFAULT_SETTINGS.defaultCurrency;

  return {
    autoPurchaseEnabled: bool(record.auto_purchase_enabled, DEFAULT_SETTINGS.autoPurchaseEnabled),
    emergencyStop: bool(record.emergency_stop, DEFAULT_SETTINGS.emergencyStop),
    minProfitMarginPercent: num(record.min_margin_percent, DEFAULT_SETTINGS.minProfitMarginPercent),
    maxOrderAmountMinor: num(record.max_order_amount_minor, DEFAULT_SETTINGS.maxOrderAmountMinor),
    dailyPurchasingLimitMinor: num(
      record.daily_purchasing_limit_minor,
      DEFAULT_SETTINGS.dailyPurchasingLimitMinor
    ),
    defaultCurrency
  };
}

function serializeAutomationSettings(settings: AutomationSettings): Record<string, unknown> {
  return {
    auto_purchase_enabled: settings.autoPurchaseEnabled,
    emergency_stop: settings.emergencyStop,
    min_margin_percent: settings.minProfitMarginPercent,
    max_order_amount_minor: settings.maxOrderAmountMinor,
    daily_purchasing_limit_minor: settings.dailyPurchasingLimitMinor,
    default_currency: settings.defaultCurrency
  };
}

export async function getSettings(): Promise<AutomationSettings> {
  const supabase = getAdminClient();
  if (!supabase) return { ...DEFAULT_SETTINGS };
  const { data, error } = await supabase
    .from('system_settings')
    .select('value')
    .eq('key', 'automation')
    .maybeSingle();
  if (error) {
    logError('getSettings', error);
    return { ...DEFAULT_SETTINGS };
  }
  return parseAutomationSettings(data?.value);
}

export async function updateSettings(
  patch: Partial<AutomationSettings>,
  actor: AuditActor
): Promise<AutomationSettings> {
  const supabase = getAdminClient();
  if (!supabase) throw new Error(SUPABASE_SETUP_HINT);
  const current = await getSettings();
  const next: AutomationSettings = { ...current, ...patch };
  const { error } = await supabase.from('system_settings').upsert({
    key: 'automation',
    value: serializeAutomationSettings(next),
    updated_by: actor.id,
    updated_at: new Date().toISOString()
  });
  if (error) {
    logError('updateSettings', error);
    throw new Error('Could not save settings.');
  }
  await pushAudit(actor, 'settings.update', 'automation', 'automation', JSON.stringify(patch));
  return next;
}

export async function pushAudit(
  actor: AuditActor,
  action: string,
  resourceType: string,
  resourceId: string,
  detail = ''
): Promise<void> {
  const supabase = getAdminClient();
  if (!supabase) return;
  const { error } = await supabase.from('audit_logs').insert({
    actor_id: actor.id,
    actor_email: actor.email,
    action,
    resource_type: resourceType,
    resource_id: resourceId,
    detail
  });
  if (error) logError('pushAudit', error);
}

export async function getAuditLog(limit = 200): Promise<AuditLog[]> {
  const supabase = getAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, actor_id, actor_email, action, resource_type, resource_id, detail, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    logError('getAuditLog', error);
    return [];
  }
  return ((data ?? []) as AuditRow[]).map((row) => ({
    id: String(row.id),
    actorId: row.actor_id ?? '',
    actorEmail: row.actor_email,
    action: row.action,
    resourceType: row.resource_type,
    resourceId: row.resource_id,
    detail: row.detail,
    createdAt: row.created_at
  }));
}

export async function getOrders(): Promise<Order[]> {
  const supabase = getAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .order('created_at', { ascending: false });
  if (error) {
    logError('getOrders', error);
    return [];
  }
  return ((data ?? []) as OrderRow[]).map(mapOrder);
}

export async function getOrderById(id: string): Promise<Order | null> {
  if (!UUID_RE.test(id)) return null;
  const supabase = getAdminClient();
  if (!supabase) return null;
  const { data, error } = await supabase.from('orders').select(ORDER_SELECT).eq('id', id).maybeSingle();
  if (error) {
    logError('getOrderById', error);
    return null;
  }
  return data ? mapOrder(data as OrderRow) : null;
}

export async function getOrdersForUser(userId: string): Promise<Order[]> {
  if (!UUID_RE.test(userId)) return [];
  const supabase = getAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) {
    logError('getOrdersForUser', error);
    return [];
  }
  return ((data ?? []) as OrderRow[]).map(mapOrder);
}

export async function getTransactions(limit = 500): Promise<TransactionRecord[]> {
  const supabase = getAdminClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('transactions')
    .select('id, order_id, user_id, type, amount_minor, currency, reference, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) {
    logError('getTransactions', error);
    return [];
  }
  return ((data ?? []) as TransactionRow[]).map((row) => ({
    id: row.id,
    orderId: row.order_id,
    userId: row.user_id,
    type: row.type,
    amountMinor: Number(row.amount_minor),
    currency: row.currency as Currency,
    reference: row.reference ?? '',
    createdAt: row.created_at
  }));
}

async function recordTransition(
  supabase: SupabaseClient,
  orderId: string,
  status: OrderStatus,
  note: string,
  extra: Record<string, unknown> = {}
): Promise<boolean> {
  const now = new Date().toISOString();
  const { error: historyError } = await supabase
    .from('order_status_history')
    .insert({ order_id: orderId, status, note });
  if (historyError) {
    logError('recordTransition.history', historyError);
    return false;
  }
  const { error: updateError } = await supabase
    .from('orders')
    .update({ status, updated_at: now, ...extra })
    .eq('id', orderId);
  if (updateError) {
    logError('recordTransition.update', updateError);
    return false;
  }
  return true;
}

export interface CheckoutInput {
  userId: string;
  userEmail: string;
  items: Array<{ variantId: string; quantity: number }>;
  idempotencyKey: string;
  region: Region;
}

export type CheckoutResult =
  | { ok: true; order: Order; checkoutUrl?: string }
  | { ok: false; error: string; code?: string; status?: number };

const IDEMPOTENCY_USED: CheckoutResult = {
  ok: false,
  error: 'This checkout key was already used. Please refresh your cart and try again.',
  code: 'IDEMPOTENCY_KEY_USED',
  status: 409
};

export async function createCheckoutOrder(input: CheckoutInput): Promise<CheckoutResult> {
  const supabase = getAdminClient();
  if (!supabase) return { ok: false, error: SUPABASE_SETUP_HINT, code: 'NOT_CONFIGURED', status: 503 };
  if (!getChargilyConfig()) {
    return { ok: false, error: PAYMENT_SETUP_HINT, code: 'PAYMENT_NOT_CONFIGURED', status: 503 };
  }

  const { data: existingRow, error: existingError } = await supabase
    .from('orders')
    .select(ORDER_SELECT)
    .eq('user_id', input.userId)
    .eq('idempotency_key', input.idempotencyKey)
    .maybeSingle();
  if (existingError) {
    logError('createCheckoutOrder.existing', existingError);
    return { ok: false, error: 'Could not check your existing order. Please try again.', status: 500 };
  }
  if (existingRow) {
    const existing = mapOrder(existingRow as OrderRow);
    if (existing.status === 'PENDING' || existing.status === 'PAYMENT_PROCESSING') {
      const { data: payment } = await supabase
        .from('payments')
        .select('provider_checkout_url, status')
        .eq('order_id', existing.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (payment?.status === 'pending' && payment.provider_checkout_url) {
        return { ok: true, order: existing, checkoutUrl: payment.provider_checkout_url as string };
      }
      return IDEMPOTENCY_USED;
    }
    if (existing.status === 'CANCELLED') return IDEMPOTENCY_USED;
    // Already paid or in fulfillment: never create a second charge for the same key.
    return { ok: true, order: existing };
  }

  const resolvedMap = await getVariantsByIds(input.items.map((item) => item.variantId));
  const resolved: Array<ResolvedCheckoutLine | null> = input.items.map((item) => {
    const found = resolvedMap.get(item.variantId);
    return found ? { product: found.product, variant: found.variant, quantity: item.quantity } : null;
  });
  const validation = validateOrderLines(input.items, resolved, input.region);
  if (!validation.ok) return { ok: false, error: validation.error, status: 400 };

  const amount = toChargilyAmount(validation.subtotalMinor, validation.currency);
  if (!amount.ok) return { ok: false, error: amount.error, status: 400 };

  const orderId = crypto.randomUUID();
  const year = new Date().getUTCFullYear();
  let reference = '';
  let orderInserted = false;
  for (let attempt = 0; attempt < 3 && !orderInserted; attempt++) {
    reference = `DGX-${year}-${crypto.randomInt(100000, 1000000)}`;
    const { error } = await supabase.from('orders').insert({
      id: orderId,
      reference,
      user_id: input.userId,
      status: 'PENDING',
      currency: validation.currency,
      subtotal_minor: validation.subtotalMinor,
      fees_minor: 0,
      total_minor: validation.subtotalMinor,
      payment_provider: 'chargily',
      payment_status: 'pending',
      idempotency_key: input.idempotencyKey
    });
    if (!error) {
      orderInserted = true;
      break;
    }
    if (error.code === '23505' && !String(error.message).includes('reference')) return IDEMPOTENCY_USED;
    if (error.code !== '23505') {
      logError('createCheckoutOrder.order', error);
      return { ok: false, error: 'Could not create your order. Please try again.', status: 500 };
    }
  }
  if (!orderInserted) {
    return { ok: false, error: 'Could not allocate an order reference. Please try again.', status: 500 };
  }

  const { error: itemsError } = await supabase.from('order_items').insert(
    validation.lines.map((line) => ({
      order_id: orderId,
      product_id: line.product.id,
      variant_id: line.variant.id,
      product_name: line.product.name,
      variant_label: line.variant.label,
      quantity: line.quantity,
      unit_price_minor: line.variant.retailPriceMinor,
      currency: validation.currency,
      region: line.variant.region
    }))
  );
  if (itemsError) {
    logError('createCheckoutOrder.items', itemsError);
    await supabase.from('orders').delete().eq('id', orderId);
    return { ok: false, error: 'Could not save order items. Please try again.', status: 500 };
  }

  const { error: historyError } = await supabase
    .from('order_status_history')
    .insert({ order_id: orderId, status: 'PENDING', note: 'Order created — awaiting payment' });
  if (historyError) logError('createCheckoutOrder.history', historyError);

  const { data: paymentRow, error: paymentError } = await supabase
    .from('payments')
    .insert({
      order_id: orderId,
      provider: 'chargily',
      amount_minor: validation.subtotalMinor,
      currency: validation.currency,
      status: 'pending',
      idempotency_key: input.idempotencyKey
    })
    .select('id')
    .single();
  if (paymentError || !paymentRow) {
    logError('createCheckoutOrder.payment', paymentError);
    await supabase.from('orders').delete().eq('id', orderId);
    return { ok: false, error: 'Could not start the payment. Please try again.', status: 500 };
  }
  const paymentId = paymentRow.id as string;

  const appUrl = getAppUrl();
  const checkout = await createChargilyCheckout({
    amountDzd: amount.amount,
    successUrl: `${appUrl}/account/orders/${orderId}?payment=success`,
    failureUrl: `${appUrl}/account/orders/${orderId}?payment=failed`,
    webhookEndpoint: `${appUrl}/api/webhooks/payment`,
    description: `DIGIX order ${reference}`,
    locale: 'en'
  });

  if (!checkout.ok) {
    const now = new Date().toISOString();
    await supabase.from('payments').update({ status: 'failed', updated_at: now }).eq('id', paymentId);
    await recordTransition(
      supabase,
      orderId,
      'CANCELLED',
      `Payment provider error: ${checkout.error}`,
      { payment_status: 'failed' }
    );
    await pushAudit(
      { id: input.userId, email: input.userEmail },
      'payment.create_failed',
      'order',
      orderId,
      checkout.error
    );
    return {
      ok: false,
      error: `Payment provider error: ${checkout.error}`,
      code: 'PAYMENT_PROVIDER_ERROR',
      status: 502
    };
  }

  const now = new Date().toISOString();
  const { error: updatePaymentError } = await supabase
    .from('payments')
    .update({
      provider_reference: checkout.data.id,
      provider_checkout_url: checkout.data.checkout_url,
      updated_at: now
    })
    .eq('id', paymentId);
  if (updatePaymentError) logError('createCheckoutOrder.updatePayment', updatePaymentError);

  await recordTransition(
    supabase,
    orderId,
    'PAYMENT_PROCESSING',
    'Chargily Pay checkout created — awaiting payment confirmation'
  );

  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: 'Order was created but could not be reloaded.', status: 500 };
  return { ok: true, order, checkoutUrl: checkout.data.checkout_url };
}

async function applyPaymentOutcome(
  paymentId: string,
  orderId: string,
  succeeded: boolean,
  note: string
): Promise<void> {
  const supabase = getAdminClient();
  if (!supabase) return;
  const now = new Date().toISOString();

  if (!succeeded) {
    const { data: failedPayment, error: paymentError } = await supabase
      .from('payments')
      .update({ status: 'failed', updated_at: now })
      .eq('id', paymentId)
      .in('status', ['pending', 'processing'])
      .select('id')
      .maybeSingle();
    if (paymentError) {
      logError('applyPaymentOutcome.failed', paymentError);
      return;
    }
    if (!failedPayment) return;

    const { data: orderRow } = await supabase.from('orders').select('id, status').eq('id', orderId).maybeSingle();
    if (!orderRow) return;
    if (orderRow.status === 'PENDING' || orderRow.status === 'PAYMENT_PROCESSING') {
      await recordTransition(supabase, orderId, 'CANCELLED', note, { payment_status: 'failed' });
    } else {
      await supabase
        .from('orders')
        .update({ payment_status: 'failed', updated_at: now })
        .eq('id', orderId);
    }
    await pushAudit(WEBHOOK_ACTOR, 'payment.failed', 'order', orderId, note);
    return;
  }

  const { data: updatedPayment, error: paymentError } = await supabase
    .from('payments')
    .update({ status: 'succeeded', webhook_verified_at: now, updated_at: now })
    .eq('id', paymentId)
    .in('status', ['pending', 'processing'])
    .select('id, order_id, amount_minor, currency')
    .maybeSingle();
  if (paymentError) {
    logError('applyPaymentOutcome.payment', paymentError);
    return;
  }
  if (!updatedPayment) return;

  const { data: orderRow } = await supabase
    .from('orders')
    .select('id, status, payment_status, user_id')
    .eq('id', orderId)
    .maybeSingle();
  if (!orderRow) return;

  const { error: saleError } = await supabase.from('transactions').insert({
    order_id: orderId,
    user_id: orderRow.user_id,
    type: 'sale',
    amount_minor: updatedPayment.amount_minor,
    currency: updatedPayment.currency,
    reference: paymentId
  });
  if (saleError) logError('applyPaymentOutcome.sale', saleError);

  if (orderRow.status === 'PENDING' || orderRow.status === 'PAYMENT_PROCESSING') {
    await recordTransition(supabase, orderId, 'PAID', note, { payment_status: 'succeeded' });
    await pushAudit(WEBHOOK_ACTOR, 'payment.succeeded', 'order', orderId, note);
    await fulfillPaidOrder(orderId);
  } else {
    await supabase
      .from('orders')
      .update({ payment_status: 'succeeded', updated_at: now })
      .eq('id', orderId);
    await pushAudit(
      WEBHOOK_ACTOR,
      'payment.succeeded',
      'order',
      orderId,
      `${note} (order was already ${orderRow.status})`
    );
  }
}

async function fulfillPaidOrder(orderId: string): Promise<void> {
  const supabase = getAdminClient();
  if (!supabase) return;
  const { data: orderRow, error: orderError } = await supabase
    .from('orders')
    .select('id, user_id, reference, status, order_items(*)')
    .eq('id', orderId)
    .maybeSingle();
  if (orderError || !orderRow) {
    if (orderError) logError('fulfillPaidOrder', orderError);
    return;
  }
  if (orderRow.status !== 'PAID') return;

  const settings = await getSettings();
  if (settings.emergencyStop) {
    await recordTransition(
      supabase,
      orderId,
      'MANUAL_REVIEW',
      'Emergency stop active — fulfillment held for manual review'
    );
    await pushAudit(FULFILLMENT_ACTOR, 'fulfillment.held', 'order', orderId, 'Emergency stop active');
    return;
  }

  await recordTransition(supabase, orderId, 'SUPPLIER_CHECK', 'Checking authorized supplier offers');

  const items = (orderRow.order_items ?? []) as OrderItemRow[];
  if (items.length === 0) {
    await recordTransition(supabase, orderId, 'MANUAL_REVIEW', 'Order has no items — manual review required');
    return;
  }

  const [suppliers, offers] = await Promise.all([listSuppliers(), listOffers()]);
  const lineNotes: string[] = [];
  let totalCost = 0;
  let anyAutoAdapter = false;

  for (const item of items) {
    const decision = selectBestOffer({
      retailMinor: Number(item.unit_price_minor),
      currency: item.currency as Currency,
      region: item.region as Region,
      offers: offers.filter((offer) => offer.variantId === item.variant_id),
      suppliers,
      minMarginPercent: settings.minProfitMarginPercent,
      autoPurchaseEnabled: settings.autoPurchaseEnabled,
      maxOrderAmountMinor: settings.maxOrderAmountMinor
    });
    if (!decision.selected) {
      await recordTransition(
        supabase,
        orderId,
        'MANUAL_REVIEW',
        `Supplier check failed for ${item.product_name} — ${item.variant_label}: ${decision.reason}`
      );
      await pushAudit(FULFILLMENT_ACTOR, 'fulfillment.manual_review', 'order', orderId, decision.reason);
      return;
    }
    const selected = decision.selected;
    totalCost += selected.costMinor * item.quantity;
    const supplier = suppliers.find((s) => s.id === selected.supplierId);
    const adapter = supplierManager.getByAdapter(supplier?.adapter ?? 'manual');
    if (adapter.supportsAutoPurchase) anyAutoAdapter = true;
    lineNotes.push(
      `${item.product_name} — ${item.variant_label} x${item.quantity}: ${selected.supplierName} (${adapter.label})`
    );
  }

  if (totalCost > settings.dailyPurchasingLimitMinor) {
    await recordTransition(
      supabase,
      orderId,
      'MANUAL_REVIEW',
      'Daily purchasing limit exceeded — manual review required'
    );
    await pushAudit(
      FULFILLMENT_ACTOR,
      'fulfillment.limit_exceeded',
      'order',
      orderId,
      `Estimated cost ${totalCost} exceeds daily limit ${settings.dailyPurchasingLimitMinor}`
    );
    return;
  }

  if (!settings.autoPurchaseEnabled) {
    await recordTransition(
      supabase,
      orderId,
      'MANUAL_REVIEW',
      `Auto-purchase is disabled - supplier offer selected (${lineNotes.join('; ')})`
    );
    await pushAudit(FULFILLMENT_ACTOR, 'fulfillment.manual_review', 'order', orderId, 'Auto-purchase disabled');
    return;
  }

  await recordTransition(
    supabase,
    orderId,
    'PURCHASING',
    `Auto-purchase enabled - supplier selected: ${lineNotes.join('; ')}`
  );

  if (!anyAutoAdapter) {
    const manualNote = 'Supplier purchase requires operator action. Buy the item from the selected supplier, then record the delivered key in Admin -> Orders.';
    await recordTransition(supabase, orderId, 'FULFILLMENT_PENDING', manualNote);
    await pushAudit(FULFILLMENT_ACTOR, 'fulfillment.pending', 'order', orderId, manualNote);
    return;
  }

  const deliveriesOut = [];
  let purchaseRef = '';
  for (const item of items) {
    const decision = selectBestOffer({
      retailMinor: Number(item.unit_price_minor),
      currency: item.currency as Currency,
      region: item.region as Region,
      offers: offers.filter((offer) => offer.variantId === item.variant_id),
      suppliers,
      minMarginPercent: settings.minProfitMarginPercent,
      autoPurchaseEnabled: settings.autoPurchaseEnabled,
      maxOrderAmountMinor: settings.maxOrderAmountMinor
    });
    const selected = decision.selected;
    if (!selected) {
      await recordTransition(supabase, orderId, 'MANUAL_REVIEW', `Supplier offer no longer available for ${item.product_name} - ${item.variant_label}.`);
      return;
    }
    const supplier = suppliers.find((sup) => sup.id === selected.supplierId);
    const adapter = supplierManager.getByAdapter(supplier?.adapter ?? 'manual');
    const result = await adapter.purchase({
      supplierName: selected.supplierName,
      supplierSku: selected.supplierSku ?? '',
      orderReference: String((orderRow as OrderRow).reference ?? orderId),
      variantLabel: item.product_name + ' - ' + item.variant_label,
      quantity: item.quantity
    });
    if (!result.success || !result.deliveredSecret) {
      await recordTransition(supabase, orderId, 'PURCHASE_FAILED', `Automatic purchase failed: ${result.message}`);
      await pushAudit(FULFILLMENT_ACTOR, 'fulfillment.purchase_failed', 'order', orderId, result.message);
      return;
    }
    deliveriesOut.push(result.deliveredSecret);
    if (result.transactionRef) purchaseRef = result.transactionRef;
  }

  const secret = deliveriesOut.join('\n').trim();
  if (!secret) {
    await recordTransition(supabase, orderId, 'PURCHASE_FAILED', 'Automatic purchase returned an empty delivery.');
    return;
  }
  if (!isEncryptionConfigured()) {
    await recordTransition(supabase, orderId, 'MANUAL_REVIEW', ENCRYPTION_SETUP_HINT);
    return;
  }
  const ciphertext = encryptSecret(secret);
  const { error: keyError } = await supabase.from('encrypted_keys').insert({ order_id: orderId, ciphertext, key_version: 1 });
  if (keyError) {
    logError('fulfillPaidOrder.key', keyError);
    await recordTransition(supabase, orderId, 'MANUAL_REVIEW', 'Purchased but could not store the encrypted key. Check logs.');
    return;
  }
  const deliveredAt = new Date().toISOString();
  const { error: deliveryError } = await supabase.from('deliveries').insert({
    order_id: orderId,
    delivered_at: deliveredAt,
    reveal_count: 0,
    max_reveals: 3,
    masked_preview: maskKey(secret)
  });
  if (deliveryError) {
    logError('fulfillPaidOrder.delivery', deliveryError);
    await recordTransition(supabase, orderId, 'MANUAL_REVIEW', 'Purchased but could not create delivery record. Check logs.');
    return;
  }
  if (totalCost > 0) {
    const { error: txError } = await supabase.from('transactions').insert({
      order_id: orderId,
      user_id: (orderRow as OrderRow).user_id ?? null,
      type: 'supplier_purchase',
      amount_minor: -totalCost,
      currency: ((items[0]?.currency ?? 'DZD') ?? 'DZD'),
      reference: purchaseRef || 'auto'
    });
    if (txError) logError('fulfillPaidOrder.tx', txError);
  }
  if (purchaseRef) {
    await supabase.from('orders').update({ supplier_transaction_ref: purchaseRef, updated_at: deliveredAt }).eq('id', orderId);
  }
  await recordTransition(supabase, orderId, 'FULFILLED', 'Supplier purchase completed automatically - key encrypted and attached.');
  await recordTransition(supabase, orderId, 'DELIVERED', 'Digital delivery ready - customer can reveal the key in Library');
  await pushAudit(FULFILLMENT_ACTOR, 'fulfillment.delivered', 'order', orderId, purchaseRef ? ('Supplier ref ' + purchaseRef) : 'Automatic delivery');
}

export type WebhookResult = { ok: boolean; status: number; error?: string; duplicate?: boolean };

export async function processChargilyWebhook(rawBody: string, signature: string): Promise<WebhookResult> {
  const config = getChargilyConfig();
  if (!config) return { ok: false, status: 503, error: PAYMENT_SETUP_HINT };

  if (!verifyWebhookSignature(rawBody, signature, config.secretKey)) {
    return { ok: false, status: 401, error: 'Invalid webhook signature.' };
  }

  let event: { id?: unknown; type?: unknown; data?: { id?: unknown } };
  try {
    event = JSON.parse(rawBody) as { id?: unknown; type?: unknown; data?: { id?: unknown } };
  } catch {
    return { ok: false, status: 400, error: 'Invalid webhook payload.' };
  }
  const eventId = typeof event.id === 'string' ? event.id : '';
  const eventType = typeof event.type === 'string' ? event.type : '';
  const checkoutId = typeof event.data?.id === 'string' ? event.data.id : '';
  if (!eventId || !eventType || !checkoutId) {
    return { ok: false, status: 400, error: 'Webhook event is missing id, type or checkout id.' };
  }

  const supabase = getAdminClient();
  if (!supabase) return { ok: false, status: 503, error: SUPABASE_SETUP_HINT };

  const { error: dedupError } = await supabase.from('payment_webhook_events').insert({
    id: eventId,
    provider: 'chargily',
    event_type: eventType,
    provider_reference: checkoutId
  });
  if (dedupError) {
    if (dedupError.code === '23505') return { ok: true, status: 200, duplicate: true };
    logError('processChargilyWebhook.dedup', dedupError);
    return { ok: false, status: 500, error: 'Could not record the webhook event.' };
  }

  const { data: paymentRow, error: paymentError } = await supabase
    .from('payments')
    .select('id, order_id, status')
    .eq('provider_reference', checkoutId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (paymentError) {
    logError('processChargilyWebhook.payment', paymentError);
    return { ok: false, status: 500, error: 'Could not look up the payment.' };
  }
  if (!paymentRow) {
    await pushAudit(
      WEBHOOK_ACTOR,
      'payment.webhook_unmatched',
      'payment',
      checkoutId,
      `Event ${eventType} (${eventId}) has no matching payment`
    );
    return { ok: true, status: 200 };
  }

  const payment = paymentRow as Pick<PaymentRow, 'id' | 'order_id' | 'status'>;
  if (eventType === 'checkout.paid') {
    await applyPaymentOutcome(payment.id, payment.order_id, true, `Chargily event ${eventType}`);
  } else if (
    eventType === 'checkout.failed' ||
    eventType === 'checkout.canceled' ||
    eventType === 'checkout.expired'
  ) {
    await applyPaymentOutcome(payment.id, payment.order_id, false, `Chargily event ${eventType}`);
  } else {
    await pushAudit(
      WEBHOOK_ACTOR,
      'payment.webhook_ignored',
      'payment',
      payment.id,
      `Unhandled event type ${eventType}`
    );
  }
  return { ok: true, status: 200 };
}

export type FulfillResult = { ok: true; order: Order } | { ok: false; error: string; status: number };

export interface ManualFulfillmentInput {
  orderId: string;
  secret: string;
  supplierReference?: string;
  actor: AuditActor;
}

export async function fulfillOrderManually(input: ManualFulfillmentInput): Promise<FulfillResult> {
  const supabase = getAdminClient();
  if (!supabase) return { ok: false, error: SUPABASE_SETUP_HINT, status: 503 };
  if (!isEncryptionConfigured()) return { ok: false, error: ENCRYPTION_SETUP_HINT, status: 503 };

  const order = await getOrderById(input.orderId);
  if (!order) return { ok: false, error: 'Order not found.', status: 404 };
  if (order.paymentStatus !== 'succeeded') {
    return { ok: false, error: `Only paid orders can be fulfilled (payment status: ${order.paymentStatus}).`, status: 409 };
  }
  if (!FULFILLABLE_STATUSES.includes(order.status)) {
    return { ok: false, error: `An order in status ${order.status} cannot be fulfilled.`, status: 409 };
  }
  if (order.delivery) return { ok: false, error: 'This order already has a delivery.', status: 409 };

  const secret = input.secret.trim();
  if (secret.length < 4) return { ok: false, error: 'Enter the delivered key or code.', status: 400 };

  const offers = await listOffers();
  let totalCost = 0;
  let supplierId: string | null = null;
  for (const item of order.items) {
    const candidates = offers
      .filter((offer) => offer.variantId === item.variantId && offer.enabled)
      .sort((a, b) => a.costMinor - b.costMinor);
    const cheapest = candidates[0];
    if (cheapest) {
      totalCost += cheapest.costMinor * item.quantity;
      supplierId = supplierId ?? cheapest.supplierId;
    }
  }

  const now = new Date().toISOString();
  const ciphertext = encryptSecret(secret);

  const { error: keyError } = await supabase
    .from('encrypted_keys')
    .insert({ order_id: order.id, ciphertext, key_version: 1 });
  if (keyError) {
    logError('fulfillOrderManually.key', keyError);
    return { ok: false, error: 'Could not store the encrypted delivery.', status: 500 };
  }

  const { error: deliveryError } = await supabase.from('deliveries').insert({
    order_id: order.id,
    delivered_at: now,
    reveal_count: 0,
    max_reveals: 3,
    masked_preview: maskKey(secret)
  });
  if (deliveryError) {
    logError('fulfillOrderManually.delivery', deliveryError);
    return { ok: false, error: 'Could not create the delivery record.', status: 500 };
  }

  const supplierReference = input.supplierReference?.trim() || '';
  if (totalCost > 0) {
    const { error: txError } = await supabase.from('transactions').insert({
      order_id: order.id,
      user_id: order.userId,
      type: 'supplier_purchase',
      amount_minor: -totalCost,
      currency: order.currency,
      supplier_id: supplierId,
      reference: supplierReference || 'manual'
    });
    if (txError) logError('fulfillOrderManually.tx', txError);
  }

  if (supplierReference) {
    const { error: refError } = await supabase
      .from('orders')
      .update({ supplier_transaction_ref: supplierReference, updated_at: now })
      .eq('id', order.id);
    if (refError) logError('fulfillOrderManually.ref', refError);
  }

  const fulfilled = await recordTransition(
    supabase,
    order.id,
    'FULFILLED',
    'Supplier purchase recorded — digital key encrypted and attached to the order'
  );
  if (fulfilled) {
    await recordTransition(
      supabase,
      order.id,
      'DELIVERED',
      'Digital delivery ready — customer can reveal the key in Library'
    );
  }
  await pushAudit(
    input.actor,
    'order.fulfill',
    'order',
    order.id,
    `Manual fulfillment recorded${supplierReference ? ` (supplier ref ${supplierReference})` : ''}`
  );

  const updated = await getOrderById(order.id);
  if (!updated) return { ok: false, error: 'Order was fulfilled but could not be reloaded.', status: 500 };
  return { ok: true, order: updated };
}

export type RevealResult = { ok: true; secret: string } | { ok: false; error: string; status: number };

export interface RevealActor {
  uid: string;
  email: string;
  role: Role;
}

export async function revealOrderSecret(orderId: string, actor: RevealActor): Promise<RevealResult> {
  const supabase = getAdminClient();
  if (!supabase) return { ok: false, error: SUPABASE_SETUP_HINT, status: 503 };
  if (!isEncryptionConfigured()) return { ok: false, error: ENCRYPTION_SETUP_HINT, status: 503 };

  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: 'Order not found.', status: 404 };
  const canViewAll = hasPermission(actor.role, 'orders.view');
  if (order.userId !== actor.uid && !canViewAll) {
    return { ok: false, error: 'Not authorized to view this delivery.', status: 403 };
  }
  if (!order.delivery) {
    return { ok: false, error: 'No digital delivery available yet.', status: 404 };
  }
  if (order.delivery.revealCount >= order.delivery.maxReveals) {
    return { ok: false, error: 'Reveal limit reached. Contact support.', status: 429 };
  }

  const { data: keyRow, error: keyError } = await supabase
    .from('encrypted_keys')
    .select('id, ciphertext')
    .eq('order_id', order.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (keyError || !keyRow) {
    if (keyError) logError('revealOrderSecret.key', keyError);
    return { ok: false, error: 'Encrypted delivery key is missing.', status: 500 };
  }

  const nextCount = order.delivery.revealCount + 1;
  const { data: updated, error: updateError } = await supabase
    .from('deliveries')
    .update({ reveal_count: nextCount })
    .eq('id', order.delivery.id)
    .eq('reveal_count', order.delivery.revealCount)
    .select('id')
    .maybeSingle();
  if (updateError) {
    logError('revealOrderSecret.update', updateError);
    return { ok: false, error: 'Could not record the reveal. Please try again.', status: 500 };
  }
  if (!updated) {
    return { ok: false, error: 'Delivery changed while revealing. Please try again.', status: 409 };
  }

  let secret: string;
  try {
    secret = decryptSecret(keyRow.ciphertext as string);
  } catch (error) {
    logError('revealOrderSecret.decrypt', error);
    return {
      ok: false,
      error: 'Could not decrypt the delivery. Check APP_ENCRYPTION_KEY and try again.',
      status: 500
    };
  }

  await pushAudit(
    { id: actor.uid, email: actor.email },
    'delivery.reveal',
    'order',
    order.id,
    `Delivery revealed (${nextCount}/${order.delivery.maxReveals})`
  );
  return { ok: true, secret };
}

export type ActionResult = { ok: true } | { ok: false; error: string };

export async function requestRefund(orderId: string, actor: AuditActor): Promise<ActionResult> {
  const supabase = getAdminClient();
  if (!supabase) return { ok: false, error: SUPABASE_SETUP_HINT };
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: 'Order not found.' };
  if (order.paymentStatus !== 'succeeded') {
    return { ok: false, error: 'Only orders with a confirmed payment can be refunded.' };
  }
  if (!REFUNDABLE_STATUSES.includes(order.status)) {
    return { ok: false, error: `Cannot request a refund for an order in status ${order.status}.` };
  }

  const { data: existingRefund } = await supabase
    .from('refunds')
    .select('id')
    .eq('order_id', order.id)
    .in('status', ['requested', 'paid'])
    .limit(1)
    .maybeSingle();
  if (existingRefund) return { ok: false, error: 'A refund request already exists for this order.' };

  const { error: refundError } = await supabase.from('refunds').insert({
    order_id: order.id,
    amount_minor: order.totalMinor,
    currency: order.currency,
    reason: `Refund requested by ${actor.email}`,
    status: 'requested',
    requested_by: actor.id
  });
  if (refundError) {
    logError('requestRefund.insert', refundError);
    return { ok: false, error: 'Could not create the refund request.' };
  }

  const transitioned = await recordTransition(
    supabase,
    order.id,
    'REFUND_PENDING',
    'Refund requested — awaiting review'
  );
  if (!transitioned) return { ok: false, error: 'Could not update the order status.' };
  await pushAudit(actor, 'refund.request', 'order', order.id, `Refund requested for ${order.totalMinor} ${order.currency}`);
  return { ok: true };
}

export async function approveRefund(orderId: string, actor: AuditActor): Promise<ActionResult> {
  const supabase = getAdminClient();
  if (!supabase) return { ok: false, error: SUPABASE_SETUP_HINT };
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: 'Order not found.' };
  if (order.status !== 'REFUND_PENDING') {
    return { ok: false, error: 'Order is not pending a refund.' };
  }

  const now = new Date().toISOString();
  const { error: refundError } = await supabase
    .from('refunds')
    .update({ status: 'paid', approved_by: actor.id, updated_at: now })
    .eq('order_id', order.id)
    .eq('status', 'requested');
  if (refundError) {
    logError('approveRefund.refund', refundError);
    return { ok: false, error: 'Could not update the refund record.' };
  }

  const { error: paymentError } = await supabase
    .from('payments')
    .update({ status: 'refunded', updated_at: now })
    .eq('order_id', order.id)
    .eq('status', 'succeeded');
  if (paymentError) logError('approveRefund.payment', paymentError);

  const { error: txError } = await supabase.from('transactions').insert({
    order_id: order.id,
    user_id: order.userId,
    type: 'refund',
    amount_minor: -order.totalMinor,
    currency: order.currency,
    reference: 'manual-refund'
  });
  if (txError) logError('approveRefund.tx', txError);

  const transitioned = await recordTransition(
    supabase,
    order.id,
    'REFUNDED',
    'Refund approved — return the funds to the customer from your Chargily Pay merchant dashboard',
    { payment_status: 'refunded' }
  );
  if (!transitioned) return { ok: false, error: 'Could not update the order status.' };
  await pushAudit(
    actor,
    'refund.approve',
    'order',
    order.id,
    `Refund approved for ${order.totalMinor} ${order.currency}; complete the payout in the Chargily Pay dashboard`
  );
  return { ok: true };
}

export type ReconcileResult = { ok: boolean; status?: OrderStatus; error?: string };

export async function reconcileOrder(orderId: string, actor: AuditActor): Promise<ReconcileResult> {
  const supabase = getAdminClient();
  if (!supabase) return { ok: false, error: SUPABASE_SETUP_HINT };
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, error: 'Order not found.' };
  if (order.paymentStatus === 'succeeded' || order.paymentStatus === 'refunded') {
    return { ok: true, status: order.status };
  }

  const { data: paymentRow, error: paymentError } = await supabase
    .from('payments')
    .select('id, provider_reference, status')
    .eq('order_id', order.id)
    .not('provider_reference', 'is', null)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (paymentError) {
    logError('reconcileOrder.payment', paymentError);
    return { ok: false, error: 'Could not load the payment record.' };
  }
  const payment = paymentRow as Pick<PaymentRow, 'id' | 'provider_reference' | 'status'> | null;
  if (!payment?.provider_reference) {
    return { ok: false, error: 'No payment reference found to reconcile.' };
  }

  const remote = await getChargilyCheckout(payment.provider_reference);
  if (!remote.ok) return { ok: false, error: remote.error };

  const remoteStatus = remote.data.status;
  if (remoteStatus === 'paid') {
    await applyPaymentOutcome(payment.id, order.id, true, 'Reconciled with Chargily Pay checkout status: paid');
  } else if (remoteStatus === 'failed' || remoteStatus === 'canceled' || remoteStatus === 'expired') {
    await applyPaymentOutcome(
      payment.id,
      order.id,
      false,
      `Reconciled with Chargily Pay checkout status: ${remoteStatus}`
    );
  }

  await pushAudit(actor, 'order.reconcile', 'order', order.id, `Chargily Pay checkout status: ${remoteStatus}`);
  const updated = await getOrderById(order.id);
  return { ok: true, status: updated?.status ?? order.status };
}
