import type { Metadata } from 'next';
import { Inter, Rajdhani } from 'next/font/google';
import './globals.css';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { I18nProvider } from '@/components/i18n-provider';
import { getLocale } from '@/lib/locale';
import { getSession } from '@/lib/auth';
import { localeDir } from '@/lib/i18n';
import { getMessages } from '@/lib/messages';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const rajdhani = Rajdhani({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-rajdhani' });

export const metadata: Metadata = {
  title: { default: 'DIGIX - PLAY. BUY. UNLOCK.', template: '%s | DIGIX' },
  description: 'DIGIX is a premium digital gaming marketplace for game keys, gift cards and authorized top-ups.',
  metadataBase: new URL('http://localhost:3000')
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const dir = localeDir(locale);
  const t = getMessages(locale);
  const session = await getSession();
  const signedIn = Boolean(session);
  const isStaff = Boolean(session && session.role !== 'customer');

  return (
    <html lang={locale} dir={dir} data-scroll-behavior="smooth" className={`${inter.variable} ${rajdhani.variable}`}>
      <body>
        <I18nProvider value={{ locale, dir, t }}>
          <div className="min-h-screen flex flex-col bg-[#f7f8fb]">
            <SiteHeader signedIn={signedIn} isStaff={isStaff} />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
        </I18nProvider>
      </body>
    </html>
  );
}
