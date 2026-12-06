import type { Metadata, Viewport } from 'next';
import { DM_Sans, Literata } from 'next/font/google';
import './globals.css';

const literata = Literata({
  subsets: ['latin'],
  weight: ['400', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Kédem — Bible, Liturgie & Prière',
  description:
    'Évangile du jour hors-ligne, Bible catholique à 73 livres et rappels de prière quotidiens.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Kédem',
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F9F2DA' },
    { media: '(prefers-color-scheme: dark)', color: '#091024' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" data-ambiance="auto" className={`${literata.variable} ${dmSans.variable}`}>
      <body>{children}</body>
    </html>
  );
}
