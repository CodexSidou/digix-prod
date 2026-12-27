import 'server-only';
import type { PurchaseResult, SupplierAdapter, SupplierPurchaseInput } from './supplier-adapters';

const BASE_URL = 'https://exudos.gg/api/reseller/v1';

function getKey(): string | null {
  const key = process.env.EXUDOS_API_KEY?.trim();
  return key ? key : null;
}

async function exudosFetch<T>(path: string, init?: RequestInit & { noCache?: boolean }): Promise<T> {
  const key = getKey();
  if (!key) throw new Error('EXUDOS_API_KEY is not configured.');
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(init?.noCache ? { 'Cache-Control': 'no-cache' } : {}),
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers ?? {})
    },
    cache: 'no-store'
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Exudos API ${res.status}: ${text.slice(0, 200) || res.statusText}`);
  }
  return (await res.json()) as T;
}

export async function getExudosBalance() {
  return exudosFetch<{ balance: number; total_balance: number; held: number; currency: string }>('/balance', { noCache: true });
}

export async function getExudosProducts(currency: 'EUR' | 'USD' = 'EUR') {
  return exudosFetch<unknown>(`/products?currency=${encodeURIComponent(currency)}`);
}

type ExudosOrderResponse = { status?: string; deliverables?: unknown[]; [k: string]: unknown };

function extractDeliverables(data: ExudosOrderResponse): string[] {
  if (!Array.isArray(data.deliverables)) return [];
  return data.deliverables
    .map((d) => {
      if (typeof d === 'string') return d;
      if (d && typeof d === 'object') {
        const obj = d as Record<string, unknown>;
        for (const k of ['value', 'code', 'key', 'content', 'credential', 'data']) {
          if (typeof obj[k] === 'string' && obj[k]) return obj[k] as string;
        }
        try { return JSON.stringify(obj); } catch { return ''; }
      }
      return '';
    })
    .filter((s) => s.trim().length > 0);
}

export class ExudosSupplierAdapter implements SupplierAdapter {
  readonly kind = 'exudos' as const;
  readonly label = 'Exudos';
  readonly supportsAutoPurchase = true;

  async purchase(input: SupplierPurchaseInput): Promise<PurchaseResult> {
    const key = getKey();
    if (!key) {
      return { success: false, manual: false, transactionRef: '', deliveredSecret: '', message: 'EXUDOS_API_KEY is not configured.' };
    }

    const sku = input.supplierSku.trim();
    const parts = sku.split(':');
    let body: Record<string, unknown>;
    if (parts.length >= 2) {
      const productId = Number(parts[0]);
      const variantId = Number(parts[1]);
      if (!Number.isFinite(productId) || !Number.isFinite(variantId)) {
        return { success: false, manual: false, transactionRef: '', deliveredSecret: '', message: `Invalid Exudos supplier SKU "${sku}". Expected "productId:variantId".` };
      }
      body = { product_id: productId, variant_id: variantId, quantity: input.quantity };
    } else {
      const variantId = Number(sku);
      if (!Number.isFinite(variantId)) {
        return { success: false, manual: false, transactionRef: '', deliveredSecret: '', message: `Invalid Exudos supplier SKU "${sku}".` };
      }
      body = { variant_id: variantId, quantity: input.quantity };
    }

    try {
      const data = await exudosFetch<ExudosOrderResponse>('/orders', {
        method: 'POST',
        headers: { 'Idempotency-Key': input.orderReference || '' },
        body: JSON.stringify(body)
      });
      const delivered = extractDeliverables(data);
      const status = typeof data.status === 'string' ? data.status : '';
      if (delivered.length === 0) {
        return { success: false, manual: false, transactionRef: '', deliveredSecret: '', message: `Exudos order returned no deliverables (status: ${status || 'unknown'}).` };
      }
      return {
        success: true,
        manual: false,
        transactionRef: String((data as {order_id?: string}).order_id ?? (data as {id?: string}).id ?? input.orderReference),
        deliveredSecret: delivered.join('\n'),
        message: `Exudos delivered ${delivered.length} item(s).`
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Exudos purchase failed.';
      return { success: false, manual: false, transactionRef: '', deliveredSecret: '', message };
    }
  }
}
