'use client';

import { useSyncExternalStore } from 'react';

/*
 * Finds wallets installed in this browser, the way wagmi and RainbowKit do:
 *  1. EIP-6963: every modern extension (MetaMask, Rabby, Trust, Coinbase and others) announces itself,
 *     so several wallets can coexist without fighting over window.ethereum.
 *  2. Legacy window.ethereum, including the window.ethereum.providers list some wallets publish,
 *     for older extensions and in-app wallet browsers.
 * Wallets that inject late (after `ethereum#initialized`, or a few hundred ms after load) are picked up too.
 */

export interface Eip1193Provider {
  request: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
  on?: (event: string, cb: (...args: any[]) => void) => void;
  removeListener?: (event: string, cb: (...args: any[]) => void) => void;
  [flag: string]: unknown;
}

export type KnownWallet = 'metamask' | 'rabby' | 'trust' | 'coinbase';

export interface DetectedWallet {
  /** A known wallet id, or the announcing wallet's rdns */
  id: KnownWallet | string;
  name: string;
  rdns?: string;
  /** data: URI supplied by the wallet itself (EIP-6963) */
  icon?: string;
  provider: Eip1193Provider;
  via: 'eip6963' | 'window.ethereum';
}

export const KNOWN_WALLETS: { id: KnownWallet; name: string; rdns: string[]; install: string }[] = [
  { id: 'metamask', name: 'MetaMask', rdns: ['io.metamask', 'io.metamask.flask'], install: 'https://metamask.io/download/' },
  { id: 'rabby', name: 'Rabby', rdns: ['io.rabby'], install: 'https://rabby.io/' },
  { id: 'trust', name: 'Trust Wallet', rdns: ['com.trustwallet.app'], install: 'https://trustwallet.com/download' },
  { id: 'coinbase', name: 'Coinbase Wallet', rdns: ['com.coinbase.wallet'], install: 'https://www.coinbase.com/wallet/downloads' },
];

const byRdns = new Map(KNOWN_WALLETS.flatMap((w) => w.rdns.map((r) => [r, w.id] as const)));

let wallets: DetectedWallet[] = [];
let started = false;
const listeners = new Set<() => void>();

function emit() {
  wallets = [...wallets];
  listeners.forEach((l) => l());
}

function add(w: DetectedWallet) {
  const sameProvider = wallets.findIndex((x) => x.provider === w.provider);
  const sameId = wallets.findIndex((x) => x.id === w.id);
  if (w.via === 'eip6963') {
    // An announcement is authoritative: it replaces a legacy guess for the same wallet or provider.
    const i = sameProvider >= 0 ? sameProvider : sameId >= 0 && wallets[sameId].via === 'window.ethereum' ? sameId : -1;
    if (i >= 0) wallets.splice(i, 1, w);
    else if (sameId < 0 || w.rdns !== wallets[sameId].rdns) wallets.push(w);
    else return;
  } else {
    if (sameProvider >= 0 || sameId >= 0) return;
    wallets.push(w);
  }
  emit();
}

/** Identifies a legacy injected provider by the flags wallets set on it. */
function legacyId(p: Eip1193Provider): KnownWallet | 'injected' {
  if (p.isRabby) return 'rabby';
  if (p.isTrust || p.isTrustWallet) return 'trust';
  if (p.isCoinbaseWallet || p.isCoinbaseBrowser) return 'coinbase';
  // Several wallets set isMetaMask for compatibility; the ones above are ruled out first.
  if (p.isMetaMask && !p.isBraveWallet && !p.isPhantom && !p.isOkxWallet) return 'metamask';
  return 'injected';
}

function scanLegacy() {
  let eth: any;
  try {
    eth = (window as any).ethereum;
  } catch {
    return;
  }
  if (!eth?.request) return;
  const list: Eip1193Provider[] = Array.isArray(eth.providers) && eth.providers.length ? eth.providers : [eth];
  for (const p of list) {
    if (!p?.request) continue;
    const id = legacyId(p);
    const known = KNOWN_WALLETS.find((w) => w.id === id);
    add({ id, name: known?.name ?? 'Browser wallet', provider: p, via: 'window.ethereum' });
  }
}

/** Starts listening. Safe to call repeatedly; does nothing on the server. */
export function startWalletDiscovery() {
  if (started || typeof window === 'undefined') return;
  started = true;
  window.addEventListener('eip6963:announceProvider', (e: Event) => {
    const detail = (e as CustomEvent).detail;
    if (!detail?.provider?.request || !detail.info) return;
    const { info, provider } = detail;
    const id = byRdns.get(info.rdns) ?? info.rdns ?? info.uuid;
    add({ id, name: info.name, rdns: info.rdns, icon: info.icon, provider, via: 'eip6963' });
  });
  requestWallets();
  window.addEventListener('ethereum#initialized', scanLegacy, { once: true });
  setTimeout(scanLegacy, 0);
  setTimeout(scanLegacy, 700);
  setTimeout(scanLegacy, 2000);
}

/** Asks installed wallets to announce themselves again (for example when the picker opens). */
export function requestWallets() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  scanLegacy();
}

export function getDetectedWallets() {
  return wallets;
}

const EMPTY: DetectedWallet[] = [];

/** Live list of wallets found in this browser. */
export function useDetectedWallets(): DetectedWallet[] {
  return useSyncExternalStore(
    (l) => {
      startWalletDiscovery();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => wallets,
    () => EMPTY,
  );
}

/** Whether a given known wallet is installed, by EIP-6963 rdns or legacy flags. */
export function isInstalled(id: KnownWallet, list: DetectedWallet[] = wallets) {
  return list.some((w) => w.id === id);
}
