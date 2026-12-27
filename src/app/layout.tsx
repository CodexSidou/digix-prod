import type { Metadata } from 'next';
import { Inter, Rajdhani, Cairo } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { I18nProvider } from '@/components/i18n-provider';
import { getLocale } from '@/lib/locale';
import { localeDir } from '@/lib/i18n';
import { getMessages } from '@/lib/messages';
import { getSession, hasPermission } from '@/lib/auth';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const rajdhani = Rajdhani({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-rajdhani' });
const cairo = Cairo({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], variable: '--font-cairo' });

export const metadata: Metadata = {
  title: { default: 'DIGIX — PLAY. BUY. UNLOCK.', template: '%s | DIGIX' },
  description: 'DIGIX is a premium digital gaming marketplace for game keys, gift cards and authorized top-ups.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000')
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, session] = await Promise.all([getLocale(), getSession()]);
  const dir = localeDir(locale);
  const t = getMessages(locale);
  const signedIn = Boolean(session);
  const isStaff = Boolean(session && hasPermission(session.role, 'orders.view'));

  return (
    <html
      lang={locale}
      dir={dir}
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${rajdhani.variable} ${cairo.variable}`}
    >
      <body>
        <I18nProvider value={{ locale, dir, t }}>
          <div className="min-h-screen flex flex-col">
            <SiteHeader signedIn={signedIn} isStaff={isStaff} />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
