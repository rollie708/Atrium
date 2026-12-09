'use client';

import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { ShellSkeleton } from '@/components/layout/ShellSkeleton';

// Wallet libraries touch browser storage at import time, so the app shell renders client-side only.
const AppProviders = dynamic(() => import('./AppProviders'), {
  ssr: false,
  loading: () => <ShellSkeleton />,
});

export function ClientApp({ children }: { children: ReactNode }) {
  return <AppProviders>{children}</AppProviders>;
}
