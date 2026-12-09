'use client';

import { useEffect, useRef } from 'react';
import { useAccount } from 'wagmi';
import { useAtriumStore } from '@/store/useAtriumStore';

/** Mirrors wagmi's account into the Atrium store. A connected wallet always takes precedence over a sample address. */
export function WalletSync() {
  const { address, status } = useAccount();
  const hydrated = useAtriumStore((s) => s.hydrated);
  const previous = useRef(status);

  useEffect(() => {
    if (!hydrated) return;
    const s = useAtriumStore.getState();
    if (status === 'connected' && address) {
      const same = s.isConnected && s.source === 'wallet' && s.address?.toLowerCase() === address.toLowerCase();
      if (!same) s.connectWallet(address, 'wallet');
    } else if (status === 'disconnected' && previous.current === 'connected' && s.source === 'wallet') {
      s.disconnect();
    }
    previous.current = status;
  }, [status, address, hydrated]);

  return null;
}
