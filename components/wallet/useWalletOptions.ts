'use client';

import { useMemo } from 'react';
import { useConnectors, type Connector } from 'wagmi';
import { legacyConnectorId } from '@/lib/wagmi';
import { findLegacyProvider, hasInjectedWallet, useDetectedWallets, type KnownWallet } from '@/lib/walletDetect';
import { WALLET_ICONS } from '@/lib/walletIcons';
import { PRIMARY_WALLETS, WALLETS, type WalletId, type WalletMeta } from '@/lib/wallets';

export interface WalletOption {
  /** Stable key: a WalletId, or the rdns of another announced wallet */
  key: string;
  meta: WalletMeta | null;
  name: string;
  label: string;
  icon: string;
  /** Set when the wallet can connect from this browser right now */
  connector?: Connector;
}

const RDNS = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i;

/**
 * Builds the modal's wallet row from wagmi's connectors and the browser's installed wallets.
 * Every supported wallet always shows, installed or not, on phones and desktop alike. Any other wallet
 * that announces itself (Phantom, Brave and so on) is added with its own icon; WalletConnect comes last.
 */
export function useWalletOptions(): WalletOption[] {
  const connectors = useConnectors();
  // Re-render when a legacy (window.ethereum) wallet turns up late.
  const detected = useDetectedWallets();

  return useMemo(() => {
    const byId = (id: string) => connectors.find((c) => c.id === id);

    const resolve = (id: WalletId): Connector | undefined => {
      if (id === 'browser') return hasInjectedWallet() ? byId('injected') : undefined;
      if (id === 'coinbase') return byId('coinbaseWalletSDK');
      if (id === 'walletconnect') return byId('walletConnect');
      const announced = connectors.find((c) => WALLETS[id].rdns.includes(c.id));
      if (announced) return announced;
      return findLegacyProvider(id as KnownWallet) ? byId(legacyConnectorId(id as KnownWallet)) : undefined;
    };

    const option = (id: WalletId): WalletOption => {
      const meta = WALLETS[id];
      return { key: id, meta, name: meta.name, label: meta.label, icon: meta.icon, connector: resolve(id) };
    };

    const list = PRIMARY_WALLETS.map(option);

    const known = new Set(Object.values(WALLETS).flatMap((w) => w.rdns));
    for (const c of connectors) {
      if (!RDNS.test(c.id) || known.has(c.id) || list.some((o) => o.name === c.name)) continue;
      list.push({ key: c.id, meta: null, name: c.name, label: c.name, icon: c.icon ?? WALLET_ICONS.browser, connector: c });
    }

    const wc = option('walletconnect');
    if (wc.connector) list.push(wc);
    return list;
    // `detected` is a dependency so late legacy injections are picked up.
  }, [connectors, detected]);
}
