import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { ClientApp } from '@/components/providers/ClientApp';
import { TerminalTheme } from '@/components/providers/TerminalTheme';

export const metadata: Metadata = {
  title: 'Desk',
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: '#0A0A0A',
  colorScheme: 'dark',
};

/** The app is a dark trading terminal; the public site stays light. */
export default function DeskLayout({ children }: { children: ReactNode }) {
  return (
    <div data-theme="terminal" className="min-h-dvh bg-bg text-ink">
      <TerminalTheme />
      <ClientApp>{children}</ClientApp>
    </div>
  );
}
