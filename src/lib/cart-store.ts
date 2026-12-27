'use client';

import { useSyncExternalStore } from 'react';
import type { CartItem } from '@/types';

const KEY = 'digix_cart_v1';
const EMPTY: CartItem[] = [];

let cachedRaw: string | null = null;
let cachedItems: CartItem[] = EMPTY;

function load(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as CartItem[]) : [];
  } catch {
    return [];
  }
}

function snapshot(): CartItem[] {
  if (typeof window === 'undefined') return EMPTY;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return EMPTY;
  }
  if (raw === cachedRaw) return cachedItems;
  cachedRaw = raw;
  try {
    cachedItems = raw ? (JSON.parse(raw) as CartItem[]) : EMPTY;
  } catch {
    cachedItems = EMPTY;
  }
  return cachedItems;
}

function write(items: CartItem[]) {
  localStorage.setItem(KEY, JSON.stringify(items));
  window.dispatchEvent(new Event('digix-cart'));
}

export function addToCart(item: CartItem) {
  const items = load();
  const existing = items.find((i) => i.variantId === item.variantId);
  if (existing) existing.quantity = Math.min(10, existing.quantity + item.quantity);
  else items.push({ ...item, quantity: Math.min(10, Math.max(1, item.quantity)) });
  write(items);
}

export function updateQty(variantId: string, quantity: number) {
  write(load().map((i) => (i.variantId === variantId ? { ...i, quantity } : i)).filter((i) => i.quantity > 0));
}

export function removeFromCart(variantId: string) {
  write(load().filter((i) => i.variantId !== variantId));
}

export function clearCart() {
  write([]);
}

function subscribe(cb: () => void) {
  window.addEventListener('storage', cb);
  window.addEventListener('digix-cart', cb);
  return () => {
    window.removeEventListener('storage', cb);
    window.removeEventListener('digix-cart', cb);
  };
}

export function useCart(): CartItem[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

export function useCartCount(): number {
  const items = useCart();
  return items.reduce((s, i) => s + i.quantity, 0);
}
