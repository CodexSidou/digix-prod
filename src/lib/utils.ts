import type { Currency } from '@/types';

export function formatMoney(minor: number, currency: Currency): string {
  const amount = minor / 100;
  if (currency === 'DZD') return `${amount.toFixed(2)} DA`;
  for (const fmt of ['en-US', 'en-GB']) {
    const s = new Intl.NumberFormat(fmt, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(amount);
    if (currency === 'EUR' ? s.includes('€') : s.includes('$')) return s;
  }
  return currency === 'EUR' ? `€${amount.toFixed(2)}` : `$${amount.toFixed(2)}`;
}

export function formatMoneySmart(minor: number, currency: Currency): string {
  if (currency === 'DZD') return `${(minor / 100).toFixed(2)} DA`;
  return `${currency === 'EUR' ? '€' : '$'}${(minor / 100).toFixed(2)}`;
}

const DATE_FMT = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const DATE_TIME_FMT = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'UTC' });

export function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return DATE_FMT.format(d);
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${DATE_TIME_FMT.format(d)} UTC`;
}

export function slugify(input: string): string {
  return input.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function uid(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
