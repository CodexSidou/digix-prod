export type Locale = 'en' | 'ar';
export const locales: Locale[] = ['en', 'ar'];
export const defaultLocale: Locale = 'en';
export function isLocale(v: unknown): v is Locale { return v === 'en' || v === 'ar'; }
export function localeDir(l: Locale) { return l === 'ar' ? 'rtl' : 'ltr'; }
export const localeNames: Record<Locale, string> = { en: 'English', ar: 'العربية' };
export const LOCALE_COOKIE = 'digix_locale';
