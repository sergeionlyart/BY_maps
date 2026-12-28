import { publicationFacts } from '@/lib/publicationFacts';
import type { Metadata, Viewport } from 'next';
import SiteNav from '@/components/SiteNav';
import Footer from '@/components/Footer';
import GoogleAnalytics from '@/components/GoogleAnalytics';
import { messagesFor } from '@/lib/pageMessages';
import { LangProvider, PageDictionary } from '@/lib/i18n';
import './globals.css';

const facts = publicationFacts('ru');
export const metadata: Metadata = {
  metadataBase: new URL('https://by-population-maps.vercel.app'),
  title: facts.title,
  description: facts.summary,
  openGraph: {
    type: 'website',
    siteName: 'BY Maps',
    locale: 'ru_RU',
    images: [{ url: '/og.png', width: 1200, height: 630 }],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // Для прямого входа в /be язык в HTML выставляет seo-postexport.mjs.
    <html lang="ru" suppressHydrationWarning>
      <body>
        <LangProvider>
          <PageDictionary messages={messagesFor('layout')}>
            <SiteNav />
            {children}
            <Footer />
            <GoogleAnalytics />
          </PageDictionary>
        </LangProvider>
      </body>
    </html>
  );
}
