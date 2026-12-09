'use client';

import { useSyncExternalStore } from 'react';

/*
 * Finds wallets installed in this browser, the way wagmi and RainbowKit do:
 *  1. EIP-6963: every modern extension (MetaMask, OKX, Coinbase, Rabby, Trust and others) announces itself,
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

export type KnownWallet = 'metamask' | 'okx' | 'coinbase' | 'rabby' | 'trust';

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
  { id: 'okx', name: 'OKX Wallet', rdns: ['com.okex.wallet'], install: 'https://www.okx.com/web3' },
  { id: 'coinbase', name: 'Coinbase Wallet', rdns: ['com.coinbase.wallet'], install: 'https://www.coinbase.com/wallet/downloads' },
  { id: 'rabby', name: 'Rabby', rdns: ['io.rabby'], install: 'https://rabby.io/' },
  { id: 'trust', name: 'Trust Wallet', rdns: ['com.trustwallet.app'], install: 'https://trustwallet.com/download' },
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
  if (p.isOkxWallet || p.isOKExWallet) return 'okx';
  if (p.isTrust || p.isTrustWallet) return 'trust';
  if (p.isCoinbaseWallet || p.isCoinbaseBrowser) return 'coinbase';
  // Several wallets set isMetaMask for compatibility; the ones above are ruled out first.
  if (p.isMetaMask && !p.isBraveWallet && !p.isPhantom && !p.isOkxWallet) return 'metamask';
  return 'injected';
}

/** Every provider reachable through window.ethereum (and its providers list), plus OKX's own window.okxwallet. */
function legacyProviders(): Eip1193Provider[] {
  const out: Eip1193Provider[] = [];
  try {
    const w = window as any;
    const eth = w.ethereum;
    if (eth?.request) out.push(...(Array.isArray(eth.providers) && eth.providers.length ? eth.providers : [eth]));
    if (w.okxwallet?.request && !out.includes(w.okxwallet)) out.push(w.okxwallet);
  } catch {
    // Some sandboxed frames throw on window access; treat that as no wallet.
  }
  return out.filter((p) => p?.request);
}

function scanLegacy() {
  for (const p of legacyProviders()) {
    const id = legacyId(p);
    const known = KNOWN_WALLETS.find((w) => w.id === id);
    add({ id, name: known?.name ?? 'Browser wallet', provider: p, via: 'window.ethereum' });
  }
}

/**
 * The older-style provider for one known wallet, for wallets that don't announce themselves over EIP-6963.
 * Used as the target of that wallet's injected connector.
 */
export function findLegacyProvider(id: KnownWallet): Eip1193Provider | undefined {
  if (typeof window === 'undefined') return undefined;
  if (id === 'okx') {
    const okx = (window as any).okxwallet;
    if (okx?.request) return okx;
  }
  return legacyProviders().find((p) => legacyId(p) === id);
}

/** Whether this browser exposes any injected wallet at all (window.ethereum or an announced provider). */
export function hasInjectedWallet() {
  if (typeof window === 'undefined') return false;
  return wallets.length > 0 || legacyProviders().length > 0;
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
