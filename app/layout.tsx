import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import type { ReactNode } from 'react';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { RouteTransition } from '@/components/motion/RouteTransition';
import './globals.css';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans', display: 'swap' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono', display: 'swap' });

export const metadata: Metadata = {
  title: {
    default: 'Atrium | One book for every chain you trade',
    template: '%s | Atrium',
  },
  description:
    'Atrium connects Hyperliquid, Solana, Ethereum and Base into one book, enforces your risk rules, and proposes changes that execute only with your approval.',
};

export const viewport: Viewport = {
  themeColor: '#F7F7F7',
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        {/* Site and desk swap with a page transition; each area runs its own transitions inside. */}
        <MotionProvider>
          <RouteTransition scope="area">{children}</RouteTransition>
        </MotionProvider>
      </body>
    </html>
  );
}
