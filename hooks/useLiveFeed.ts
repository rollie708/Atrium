'use client';

import { useEffect } from 'react';
import { useAtriumStore } from '@/store/useAtriumStore';

const TICK_MS = 2400;

/** Drives the mock market: prices, funding, connector heartbeats and agent scans. */
export function useLiveFeed() {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => useAtriumStore.getState().tick(), TICK_MS);
    return () => window.clearInterval(id);
  }, [ready]);
}
