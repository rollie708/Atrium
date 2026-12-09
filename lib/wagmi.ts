'use client';

import { connectorsForWallets } from '@rainbow-me/rainbowkit';
import {
  coinbaseWallet,
  injectedWallet,
  metaMaskWallet,
  rabbyWallet,
  trustWallet,
  walletConnectWallet,
} from '@rainbow-me/rainbowkit/wallets';
import { createConfig, http } from 'wagmi';
import { arbitrum, base, mainnet } from 'wagmi/chains';
import { getDetectedWallets, startWalletDiscovery, type KnownWallet } from './walletDetect';

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? '';

/** WalletConnect carries QR codes and mobile wallets (MetaMask Mobile, the Trust Wallet app, and others). */
export const hasWalletConnect = projectId.length > 0;

if (!hasWalletConnect && process.env.NODE_ENV === 'development') {
  console.warn(
    '[Atrium] NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID is not set. Installed browser wallets and Coinbase Wallet connect ' +
      'normally; add a free project ID from cloud.reown.com to enable QR codes and mobile wallets. See README.',
  );
}

/*
 * Wallet list.
 *
 * MetaMask, Rabby, Trust Wallet and Coinbase Wallet always connect through their browser extension when
 * it is installed. RainbowKit matches them by their EIP-6963 rdns, so an installed wallet is found even
 * when another extension has taken window.ethereum, and wagmi's multiInjectedProviderDiscovery adds any
 * other announced wallet (Phantom, OKX, Brave and so on) to the modal as well.
 *
 * Without a WalletConnect project ID there is no relay for QR codes. A wallet that is not installed would
 * then open a QR screen that cannot work, so in that case only installed wallets are listed (detected the
 * same way, before the modal is built), plus Coinbase Wallet, whose Smart Wallet needs no extension.
 */
startWalletDiscovery();

type WalletGroups = Parameters<typeof connectorsForWallets>[0];
type CreateWallet = WalletGroups[number]['wallets'][number];

const NAMED: Record<KnownWallet, CreateWallet> = {
  metamask: metaMaskWallet,
  rabby: rabbyWallet,
  trust: trustWallet,
  coinbase: coinbaseWallet,
};

function walletList(): WalletGroups {
  if (hasWalletConnect) {
    return [
      { groupName: 'Popular', wallets: [metaMaskWallet, rabbyWallet, trustWallet, coinbaseWallet] },
      { groupName: 'More', wallets: [walletConnectWallet, injectedWallet] },
    ];
  }
  const detected = getDetectedWallets();
  const installed = (Object.keys(NAMED) as KnownWallet[]).filter((id) => id !== 'coinbase' && detected.some((w) => w.id === id));
  return [
    { groupName: 'Popular', wallets: [...installed.map((id) => NAMED[id]), coinbaseWallet] },
    // Catches any other injected wallet that does not announce itself.
    { groupName: 'More', wallets: [injectedWallet] },
  ];
}

const connectors = connectorsForWallets(walletList(), {
  appName: 'Atrium',
  appDescription: 'Multi-chain risk desk',
  // RainbowKit requires a value; it is only contacted when a WalletConnect wallet is used.
  projectId: projectId || 'atrium-no-walletconnect',
});

export const wagmiConfig = createConfig({
  connectors,
  chains: [mainnet, arbitrum, base],
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [base.id]: http(),
  },
  // Lists every EIP-6963 wallet the browser announces, not only the ones named above.
  multiInjectedProviderDiscovery: true,
  ssr: false,
});
