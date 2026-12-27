import 'server-only';
import { createHmac, timingSafeEqual } from 'crypto';
import type { PurchaseResult, SupplierAdapter, SupplierPurchaseInput } from './supplier-adapters';

const DEFAULT_MCP_URL = 'https://api.muwarid.pro/functions/v1/reseller-mcp';

function getMcpUrl(): string {
  return process.env.MUWARID_MCP_URL?.trim() || DEFAULT_MCP_URL;
}

function getKey(): string | null {
  const key = process.env.MUWARID_API_KEY?.trim();
  return key ? key : null;
}

export function getMuwaridWebhookSecret(): string | null {
  const secret = process.env.MUWARID_WEBHOOK_SECRET?.trim();
  return secret ? secret : null;
}

export function isMuwaridConfigured(): boolean {
  return Boolean(getKey());
}

/**
 * Verifies Muwarid webhook signature:
 * X-Muwarid-Signature-V2 = HMAC-SHA256(secret, `${timestamp}.${rawBody}`)
 */
export function verifyMuwaridSignature(
  rawBody: string,
  timestamp: string | null,
  signature: string | null,
  secret = getMuwaridWebhookSecret()
): boolean {
  if (!secret || !timestamp || !signature) return false;
  const cleanSig = signature.replace(/^sha256=/i, '').trim().toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(cleanSig)) return false;

  const expected = createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');

  try {
    return timingSafeEqual(Buffer.from(cleanSig, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}

interface McpRpcResponse {
  jsonrpc?: string;
  id?: number | string | null;
  result?: {
    isError?: boolean;
    content?: Array<{ type: string; text?: string }>;
    [k: string]: unknown;
  };
  error?: { code?: number; message?: string };
}

async function muwaridToolCall<T = unknown>(
  name: string,
  args: Record<string, unknown> = {}
): Promise<T> {
  const key = getKey();
  if (!key) throw new Error('MUWARID_API_KEY is not configured.');

  const res = await fetch(getMcpUrl(), {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream'
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: Date.now(),
      method: 'tools/call',
      params: { name, arguments: args }
    }),
    cache: 'no-store'
  });

  const text = await res.text().catch(() => '');
  if (!res.ok) {
    throw new Error(`Muwarid MCP ${res.status}: ${text.slice(0, 200) || res.statusText}`);
  }

  let rpc: McpRpcResponse | null = null;
  try {
    rpc = JSON.parse(text) as McpRpcResponse;
  } catch {
    throw new Error(`Muwarid MCP returned non-JSON response: ${text.slice(0, 200)}`);
  }

  if (rpc.error) {
    throw new Error(`Muwarid MCP error: ${rpc.error.message || 'Unknown error'}`);
  }

  const contentText = rpc.result?.content?.find((c) => c.type === 'text' && typeof c.text === 'string')?.text;
  if (rpc.result?.isError) {
    throw new Error(`Muwarid tool "${name}" failed: ${contentText || 'Unknown error'}`);
  }

  if (contentText) {
    try {
      return JSON.parse(contentText) as T;
    } catch {
      return contentText as unknown as T;
    }
  }

  return (rpc.result ?? null) as T;
}

export async function getMuwaridBalance() {
  return muwaridToolCall<unknown>('get_balance');
}

export async function searchMuwaridProducts(params: {
  query?: string;
  category?: string;
  orderable_only?: boolean;
} = {}) {
  return muwaridToolCall<unknown>('search_products', params);
}

export async function getMuwaridProduct(productId: string) {
  return muwaridToolCall<unknown>('get_product', { product_id: productId });
}

export async function verifyMuwaridPlayer(productId: string, fields: Record<string, string>) {
  return muwaridToolCall<unknown>('verify_player', { product_id: productId, fields });
}

export async function getMuwaridOrder(orderId: string) {
  return muwaridToolCall<unknown>('get_order', { order_id: orderId });
}

export async function listMuwaridOrders(params: {
  limit?: number;
  status?: string;
  cursor?: string;
} = {}) {
  return muwaridToolCall<unknown>('list_orders', params);
}

function extractSecrets(data: unknown): string[] {
  if (!data) return [];
  if (typeof data === 'string') return data.trim() ? [data.trim()] : [];
  if (typeof data !== 'object') return [];

  const obj = data as Record<string, unknown>;
  const found: string[] = [];

  for (const key of ['codes', 'keys', 'deliverables', 'credentials', 'items']) {
    if (Array.isArray(obj[key])) {
      for (const item of obj[key] as unknown[]) {
        found.push(...extractSecrets(item));
      }
    }
  }
  for (const key of ['code', 'key', 'secret', 'pin', 'serial', 'value', 'content', 'delivery']) {
    if (typeof obj[key] === 'string' && obj[key]) {
      found.push((obj[key] as string).trim());
    }
  }
  for (const nested of ['order', 'result', 'data']) {
    if (obj[nested] && typeof obj[nested] === 'object') {
      found.push(...extractSecrets(obj[nested]));
    }
  }
  return [...new Set(found.filter(Boolean))];
}

export class MuwaridSupplierAdapter implements SupplierAdapter {
  readonly kind = 'muwarid' as const;
  readonly label = 'Muwarid';
  readonly supportsAutoPurchase = true;

  async purchase(input: SupplierPurchaseInput): Promise<PurchaseResult> {
    if (!getKey()) {
      return {
        success: false,
        manual: false,
        transactionRef: '',
        deliveredSecret: '',
        message: 'MUWARID_API_KEY is not configured.'
      };
    }

    const productId = input.supplierSku.trim();
    if (!productId) {
      return {
        success: false,
        manual: false,
        transactionRef: '',
        deliveredSecret: '',
        message: 'Missing Muwarid product_id in supplier SKU.'
      };
    }

    // Muwarid requires idempotency_key length between 8 and 200 chars.
    const rawRef = input.orderReference.trim() || `digix-${Date.now()}`;
    const idempotencyKey = rawRef.length >= 8 ? rawRef.slice(0, 200) : `digix-${rawRef}`;

    try {
      const data = await muwaridToolCall<Record<string, unknown>>('create_order', {
        product_id: productId,
        quantity: input.quantity,
        client_ref: input.orderReference || undefined,
        idempotency_key: idempotencyKey
      });

      const txRef = String(
        data?.order_id ??
        data?.id ??
        (data?.order as Record<string, unknown> | undefined)?.id ??
        input.orderReference
      );
      const secrets = extractSecrets(data);

      if (secrets.length === 0) {
        return {
          success: false,
          manual: true,
          transactionRef: txRef,
          deliveredSecret: '',
          message: `Muwarid order placed (${txRef}) with pending/manual delivery. Check order status or wait for webhook.`
        };
      }

      return {
        success: true,
        manual: false,
        transactionRef: txRef,
        deliveredSecret: secrets.join('\n'),
        message: `Muwarid delivered ${secrets.length} item(s).`
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Muwarid purchase failed.';
      return {
        success: false,
        manual: false,
        transactionRef: '',
        deliveredSecret: '',
        message
      };
    }
  }
}
