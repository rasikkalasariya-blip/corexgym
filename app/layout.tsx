import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import './globals.css';
import { Header, StickyCTA } from '@/components/shell';
import Footer from '@/components/footer';
import { JsonLd } from '@/components/ui';
import { businessSettings, demo, siteUrl } from '@/lib/server';

const display = localFont({
  src: [
    { path: '../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2', weight: '700' },
    { path: '../node_modules/@fontsource/barlow-condensed/files/barlow-condensed-latin-800-normal.woff2', weight: '800' },
  ],
  variable: '--font-display',
  display: 'swap',
  adjustFontFallback: false,
  fallback: ['COREXGYM Condensed Fallback', 'Arial Narrow', 'sans-serif'],
});

const body = localFont({
  src: '../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2',
  weight: '200 800',
  variable: '--font-body',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'COREXGYM — Build Your Strongest Self', template: '%s | COREXGYM' },
  description: 'Expert coaching, modern equipment and goal-led training at COREXGYM.',
  robots: demo ? { index: false, follow: false } : undefined,
  openGraph: { siteName: 'COREXGYM', images: ['/images/social.jpg'], type: 'website' },
};
export const viewport: Viewport = { themeColor: '#0B0D10', viewportFit: 'cover' };

export default function RootLayout({ children }: { children: ReactNode }) {
  const business = businessSettings();
  return <html lang="en" className={display.variable + ' ' + body.variable}><body>
    <Header /><main id="main" tabIndex={-1}>{children}</main><Footer business={business} /><StickyCTA />
    {!demo && <JsonLd value={{
      '@context': 'https://schema.org', '@type': business.address ? 'ExerciseGym' : 'Organization', name: 'COREXGYM',
      url: siteUrl, image: siteUrl + '/images/social.jpg', address: business.address || undefined,
      telephone: business.phone || undefined, email: business.email || undefined,
      sameAs: [business.instagram, business.facebook].filter(Boolean),
    }} />}
  </body></html>;
}

