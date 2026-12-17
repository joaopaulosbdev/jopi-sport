import { Suspense } from 'react';
import StoreMetrics from '@/components/StoreMetrics';
import type { Metadata } from 'next';
import { Oswald, Space_Grotesk } from 'next/font/google';
import './globals.css';
import { StoreProvider } from '@/contexts/StoreContext';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { getAssetUrl } from '@/utils/basePath';

const oswald = Oswald({
  subsets: ['latin'],
  variable: '--font-oswald',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

const faviconUrl = getAssetUrl('/images/sublogo.png');

export const metadata: Metadata = {
  title: 'JOPI SPORT SHOP | Mantos Oficiais de Futebol',
  metadataBase: new URL('https://jopisport.shop'),
  description: 'Encontre camisas de clubes e seleções, modelos retrô e edições especiais. Escolha entre pronta entrega e encomenda na Jopi Sport Shop.',
  openGraph: {
    type: 'website', locale: 'pt_BR', siteName: 'Jopi Sport Shop',
    images: [{ url: '/images/logo.png', alt: 'Jopi Sport Shop' }],
  },
  twitter: { card: 'summary', images: ['/images/sublogo.png'] },
  keywords: 'camisas de futebol, mantos oficiais, jopi sport shop, brasileirão, seleções, premier league, la liga, camisas de time',
  icons: {
    icon: faviconUrl,
    apple: faviconUrl,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className={`dark ${oswald.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#121415] text-[#e2e2e4] font-space-grotesk antialiased selection:bg-[#FFD900] selection:text-[#121415]">
        <StoreProvider>
          <Suspense fallback={null}><StoreMetrics /></Suspense>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </StoreProvider>
      </body>
    </html>
  );
}
