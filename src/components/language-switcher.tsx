'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Globe } from 'lucide-react';
import { localeNames, locales, type Locale } from '@/lib/i18n';
import { useI18n } from '@/components/i18n-provider';

export function LanguageSwitcher() {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function setLocale(next: Locale) {
    document.cookie = `digix_locale=${next}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <label className="inline-flex items-center gap-1.5 h-9 px-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] text-xs text-[#cbd5e1] hover:border-white/20 transition-colors cursor-pointer">
      <Globe size={14} className="text-[#94a3b8] shrink-0" />
      <span className="sr-only">{t.common.language}</span>
      <select
        value={locale}
        disabled={pending}
        onChange={(e) => setLocale(e.target.value as Locale)}
        className="!p-0 !pr-1 !bg-transparent !border-0 !shadow-none !text-xs font-medium text-[#cbd5e1] focus:!ring-0 cursor-pointer"
        aria-label={t.common.language}
      >
        {locales.map((l) => (
          <option key={l} value={l} className="bg-[#0d111c] text-white">{localeNames[l]}</option>
        ))}
      </select>
    </label>
  );
}
