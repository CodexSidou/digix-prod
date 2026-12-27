export interface ChargilyCheckout {
  id: string;
  status: string;
  checkout_url?: string;
  amount?: number;
  currency?: string;
}

export interface ChargilyConfig {
  secretKey: string;
  baseUrl: string;
  mode: 'test' | 'live';
}

export const PAYMENT_SETUP_HINT =
  'Online payments are not configured. Set PAYMENT_PROVIDER=chargily and CHARGILY_SECRET_KEY in .env.local (use your Chargily Pay test key with CHARGILY_MODE=test while testing).';

export function getChargilyConfig(): ChargilyConfig | null {
  const provider = (process.env.PAYMENT_PROVIDER || 'chargily').trim().toLowerCase();
  const secretKey = (process.env.CHARGILY_SECRET_KEY || '').trim();
  if (provider !== 'chargily' || !secretKey) return null;
  const requestedMode = (process.env.CHARGILY_MODE || '').trim().toLowerCase();
  const mode: 'test' | 'live' =
    requestedMode === 'live' || requestedMode === 'test'
      ? requestedMode
      : secretKey.startsWith('test_')
        ? 'test'
        : 'live';
  const baseUrl = mode === 'test' ? 'https://pay.chargily.net/test/api/v2' : 'https://pay.chargily.net/api/v2';
  return { secretKey, baseUrl, mode };
}

export type ChargilyResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status?: number };

export interface CreateCheckoutInput {
  amountDzd: number;
  successUrl: string;
  failureUrl: string;
  webhookEndpoint: string;
  description: string;
  locale: 'ar' | 'en' | 'fr';
}

function extractErrorMessage(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const record = body as Record<string, unknown>;
  if (typeof record.message === 'string' && record.message.trim()) return record.message;
  if (typeof record.error === 'string' && record.error.trim()) return record.error;
  return null;
}

async function request<T>(path: string, init: RequestInit): Promise<ChargilyResult<T>> {
  try {
    const res = await fetch(path, { ...init, cache: 'no-store' });
    const text = await res.text();
    let json: unknown = null;
    if (text) {
      try {
        json = JSON.parse(text);
      } catch {
        json = null;
      }
    }
    if (!res.ok) {
      return {
        ok: false,
        error: extractErrorMessage(json) || `Chargily Pay returned HTTP ${res.status}.`,
        status: res.status
      };
    }
    if (!json || typeof json !== 'object') {
      return { ok: false, error: 'Chargily Pay returned an unexpected response.' };
    }
    return { ok: true, data: json as T };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : 'Network error contacting Chargily Pay.'
    };
  }
}

export async function createChargilyCheckout(
  input: CreateCheckoutInput
): Promise<ChargilyResult<ChargilyCheckout>> {
  const config = getChargilyConfig();
  if (!config) return { ok: false, error: PAYMENT_SETUP_HINT };

  const result = await request<Partial<ChargilyCheckout>>(`${config.baseUrl}/checkouts`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.secretKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      amount: input.amountDzd,
      currency: 'dzd',
      success_url: input.successUrl,
      failure_url: input.failureUrl,
      webhook_endpoint: input.webhookEndpoint,
      description: input.description,
      locale: input.locale
    })
  });

  if (!result.ok) return result;
  const checkout = result.data;
  if (typeof checkout.id !== 'string' || typeof checkout.checkout_url !== 'string') {
    return { ok: false, error: 'Chargily Pay did not return a checkout URL.' };
  }
  return {
    ok: true,
    data: {
      id: checkout.id,
      status: typeof checkout.status === 'string' ? checkout.status : 'pending',
      checkout_url: checkout.checkout_url,
      amount: checkout.amount,
      currency: checkout.currency
    }
  };
}

export async function getChargilyCheckout(checkoutId: string): Promise<ChargilyResult<ChargilyCheckout>> {
  const config = getChargilyConfig();
  if (!config) return { ok: false, error: PAYMENT_SETUP_HINT };

  const result = await request<Partial<ChargilyCheckout>>(
    `${config.baseUrl}/checkouts/${encodeURIComponent(checkoutId)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${config.secretKey}` }
    }
  );
  if (!result.ok) return result;
  const checkout = result.data;
  if (typeof checkout.id !== 'string' || typeof checkout.status !== 'string') {
    return { ok: false, error: 'Chargily Pay returned an unexpected checkout object.' };
  }
  return {
    ok: true,
    data: {
      id: checkout.id,
      status: checkout.status,
      checkout_url: checkout.checkout_url,
      amount: checkout.amount,
      currency: checkout.currency
    }
  };
}
