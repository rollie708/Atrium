'use client';

import { createConfig, http } from 'wagmi';
import { arbitrum, base, mainnet } from 'wagmi/chains';
import { coinbaseWallet, injected, walletConnect } from 'wagmi/connectors';
import { findLegacyProvider, startWalletDiscovery, type KnownWallet } from './walletDetect';

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID ?? '';

/** WalletConnect adds QR codes and any mobile wallet that supports it. */
export const hasWalletConnect = projectId.length > 0;

if (!hasWalletConnect && process.env.NODE_ENV === 'development') {
  console.warn(
    '[Atrium] NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID is not set. Browser wallets, Coinbase and the phone app links work ' +
      'normally; add a free project ID from cloud.reown.com to also offer WalletConnect. See README.',
  );
}

/*
 * Connectors behind Atrium's connect modal (components/wallet/ConnectWalletModal.tsx).
 *
 *  - Installed extensions announce themselves over EIP-6963. multiInjectedProviderDiscovery turns each one
 *    into its own connector (its id is the wallet's rdns), so MetaMask, OKX, Rabby and Trust can all be
 *    installed at once and each connects to the right extension.
 *  - The legacy connectors below cover wallets and in-app browsers that only set window.ethereum.
 *  - 'injected' is the Browser Wallet tile: whatever wallet owns window.ethereum.
 *  - Coinbase uses Coinbase's SDK: the extension when installed, otherwise the Smart Wallet sign-in window.
 *  - WalletConnect is added when a project ID is configured.
 */
startWalletDiscovery();

const LEGACY_NAMES: Record<Exclude<KnownWallet, 'coinbase'>, string> = {
  metamask: 'MetaMask',
  okx: 'OKX Wallet',
  rabby: 'Rabby Wallet',
  trust: 'Trust Wallet',
};

/** Connector id for a wallet's legacy (window.ethereum) provider. */
export const legacyConnectorId = (id: KnownWallet) => `${id}Legacy`;

const legacyConnectors = (Object.keys(LEGACY_NAMES) as (keyof typeof LEGACY_NAMES)[]).map((id) =>
  injected({
    shimDisconnect: true,
    target: {
      id: legacyConnectorId(id),
      name: LEGACY_NAMES[id],
      // Resolved at connect time, so a wallet that injects late is still found.
      provider: () => findLegacyProvider(id) as any,
    },
  }),
);

const appUrl = typeof window === 'undefined' ? 'https://atrium.app' : window.location.origin;

const connectors = [
  injected({ shimDisconnect: true }),
  ...legacyConnectors,
  coinbaseWallet({ appName: 'Atrium' }),
  ...(hasWalletConnect
    ? [
        walletConnect({
          projectId,
          showQrModal: true,
          metadata: {
            name: 'Atrium',
            description: 'Multi-chain risk desk',
            url: appUrl,
            icons: [`${appUrl}/icon.svg`],
          },
        }),
      ]
    : []),
];

export const wagmiConfig = createConfig({
  connectors,
  chains: [mainnet, arbitrum, base],
  transports: {
    [mainnet.id]: http(),
    [arbitrum.id]: http(),
    [base.id]: http(),
  },
  multiInjectedProviderDiscovery: true,
  ssr: false,
});
