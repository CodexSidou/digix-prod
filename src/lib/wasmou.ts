import 'server-only';
import type { PurchaseResult, SupplierAdapter, SupplierPurchaseInput } from './supplier-adapters';

const DEFAULT_BASE_URL = 'https://api.wasmou.net/api';

function getBaseUrl(): string {
  const custom = process.env.WASMOU_BASE_URL?.trim();
  return (custom ? custom : DEFAULT_BASE_URL).replace(/\/+$/, '');
}

function getKey(): string | null {
  const key = process.env.WASMOU_API_KEY?.trim();
  return key ? key : null;
}

function getOrderEndpoint(): string | null {
  const path = process.env.WASMOU_ORDER_ENDPOINT?.trim();
  if (!path) return null;
  return path.startsWith('/') ? path : `/${path}`;
}

export function isWasmouConfigured(): boolean {
  return Boolean(getKey());
}

export interface WasmouEnvelope<T> {
  status: 'success' | 'error';
  message: string;
  data: T;
}

export interface WasmouAccount {
  user_id: number;
  name: string;
  email: string;
  balance: string;
  available_balance: number;
  credit_limit: number;
  credit_owed: number;
  credit_available: number;
  spendable_balance: number;
}

export interface WasmouBalance {
  balance: string;
  available_balance: number;
  credit_limit: number;
  credit_owed: number;
  credit_available: number;
  spendable_balance: number;
}

export interface WasmouVariant {
  id: number;
  name: string;
  price: number;
  is_available: boolean;
  input_fields: unknown[];
}

export interface WasmouProduct {
  id: number;
  name: string;
  description: string;
  image_product: string;
  category_id: number;
  is_active: number;
  requires_input: boolean;
  variants: WasmouVariant[];
}

async function wasmouFetch<T>(path: string, init?: RequestInit): Promise<WasmouEnvelope<T>> {
  const key = getKey();
  if (!key) throw new Error('WASMOU_API_KEY is not configured.');

  const res = await fetch(`${getBaseUrl()}${path}`, {
    ...init,
    headers: {
      'X-API-Key': key,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {})
    },
    cache: 'no-store'
  });

  const text = await res.text().catch(() => '');
  let parsed: WasmouEnvelope<T> | null = null;
  try {
    parsed = text ? (JSON.parse(text) as WasmouEnvelope<T>) : null;
  } catch {
    parsed = null;
  }

  if (!res.ok || parsed?.status === 'error') {
    const msg = parsed?.message || text.slice(0, 200) || res.statusText;
    throw new Error(`Wasmou API ${res.status}: ${msg}`);
  }

  if (!parsed) {
    throw new Error(`Wasmou API ${res.status}: Invalid JSON response.`);
  }

  return parsed;
}

export async function getWasmouAccount(): Promise<WasmouAccount> {
  const res = await wasmouFetch<WasmouAccount>('/account');
  return res.data;
}

export async function getWasmouBalance(): Promise<WasmouBalance> {
  const res = await wasmouFetch<WasmouBalance>('/balance');
  return res.data;
}

export async function getWasmouProducts(): Promise<WasmouProduct[]> {
  const res = await wasmouFetch<WasmouProduct[]>('/products');
  return Array.isArray(res.data) ? res.data : [];
}

export async function getWasmouOrders(): Promise<unknown[]> {
  const res = await wasmouFetch<unknown[]>('/orders');
  return Array.isArray(res.data) ? res.data : [];
}

function extractSecrets(data: unknown): string[] {
  if (!data || typeof data !== 'object') return [];
  const obj = data as Record<string, unknown>;
  const candidates: unknown[] = [];

  for (const key of ['codes', 'keys', 'deliverables', 'items', 'credentials']) {
    if (Array.isArray(obj[key])) candidates.push(...(obj[key] as unknown[]));
  }
  for (const key of ['code', 'key', 'secret', 'value', 'content', 'delivery', 'serial', 'pin']) {
    if (typeof obj[key] === 'string' && obj[key]) candidates.push(obj[key]);
  }
  if (obj.data && typeof obj.data === 'object') {
    candidates.push(...extractSecrets(obj.data));
  }

  return candidates
    .map((item) => {
      if (typeof item === 'string') return item.trim();
      if (item && typeof item === 'object') {
        const rec = item as Record<string, unknown>;
        for (const k of ['code', 'key', 'value', 'secret', 'content', 'serial', 'pin', 'credential']) {
          if (typeof rec[k] === 'string' && rec[k]) return (rec[k] as string).trim();
        }
        try { return JSON.stringify(rec); } catch { return ''; }
      }
      return '';
    })
    .filter((s) => s.length > 0);
}

/**
 * Parse a DIGIX supplier SKU for Wasmou:
 * - "productId:variantId" (e.g. "15:12")
 * - or "variantId" (e.g. "12")
 */
export function parseWasmouSku(sku: string): { productId?: number; variantId: number } | null {
  const trimmed = sku.trim();
  if (!trimmed) return null;
  const parts = trimmed.split(':');
  if (parts.length >= 2) {
    const productId = Number(parts[0]);
    const variantId = Number(parts[1]);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(variantId) || variantId <= 0) {
      return null;
    }
    return { productId, variantId };
  }
  const variantId = Number(trimmed);
  if (!Number.isInteger(variantId) || variantId <= 0) return null;
  return { variantId };
}

export class WasmouSupplierAdapter implements SupplierAdapter {
  readonly kind = 'wasmou' as const;
  readonly label = 'Wasmou';
  readonly supportsAutoPurchase = true;

  async purchase(input: SupplierPurchaseInput): Promise<PurchaseResult> {
    if (!getKey()) {
      return {
        success: false,
        manual: false,
        transactionRef: '',
        deliveredSecret: '',
        message: 'WASMOU_API_KEY is not configured.'
      };
    }

    const orderEndpoint = getOrderEndpoint();
    if (!orderEndpoint) {
      return {
        success: false,
        manual: true,
        transactionRef: '',
        deliveredSecret: '',
        message: 'Wasmou catalog/balance is connected, but WASMOU_ORDER_ENDPOINT is not set yet. Set the official order creation path from your Wasmou API docs or fulfill manually.'
      };
    }

    const parsedSku = parseWasmouSku(input.supplierSku);
    if (!parsedSku) {
      return {
        success: false,
        manual: false,
        transactionRef: '',
        deliveredSecret: '',
        message: `Invalid Wasmou supplier SKU "${input.supplierSku}". Expected "productId:variantId" or "variantId".`
      };
    }

    const payload: Record<string, unknown> = {
      ...(parsedSku.productId ? { product_id: parsedSku.productId } : {}),
      variant_id: parsedSku.variantId,
      quantity: input.quantity,
      reference: input.orderReference
    };

    try {
      const res = await wasmouFetch<Record<string, unknown>>(orderEndpoint, {
        method: 'POST',
        body: JSON.stringify(payload)
      });
      const secrets = extractSecrets(res.data);
      const txRef = String(
        res.data?.order_id ??
        res.data?.id ??
        res.data?.reference ??
        input.orderReference
      );

      if (secrets.length === 0) {
        return {
          success: false,
          manual: true,
          transactionRef: txRef,
          deliveredSecret: '',
          message: `Wasmou order submitted (${txRef}) but no instant key/code was returned in the response. Check Wasmou orders and deliver manually if pending.`
        };
      }

      return {
        success: true,
        manual: false,
        transactionRef: txRef,
        deliveredSecret: secrets.join('\n'),
        message: `Wasmou delivered ${secrets.length} item(s).`
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Wasmou purchase failed.';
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
