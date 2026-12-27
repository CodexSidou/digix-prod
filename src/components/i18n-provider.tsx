'use client';

import { createContext, useContext } from 'react';
import type { Locale } from '@/lib/i18n';
import { getMessages, type Messages } from '@/lib/messages';

export interface I18nContextValue { locale: Locale; dir: 'ltr' | 'rtl'; t: Messages; }
const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ value, children }: { value: I18nContextValue; children: React.ReactNode }) {
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    const t = getMessages('en');
    return { locale: 'en', dir: 'ltr', t };
  }
  return ctx;
}
