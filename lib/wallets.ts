import { WALLET_ICONS } from './walletIcons';
import type { KnownWallet } from './walletDetect';

/*
 * The wallets the connect modal offers, in the order it shows them.
 * Download links match the ones RainbowKit ships for each wallet.
 */

export type WalletId = 'browser' | KnownWallet | 'walletconnect';

export interface WalletDownloads {
  chrome?: string;
  edge?: string;
  firefox?: string;
  opera?: string;
  ios?: string;
  android?: string;
  /** Fallback for any platform */
  site: string;
}

export interface WalletMeta {
  id: WalletId;
  /** Full name, used in sentences and the Get a Wallet list */
  name: string;
  /** Label under the logo in the wallet row */
  label: string;
  icon: string;
  /** EIP-6963 identifiers the wallet announces */
  rdns: string[];
  downloads?: WalletDownloads;
  /** On phones without the wallet in the page: open this URL inside the wallet app's own browser. */
  openInApp?: (url: string) => string;
}

const stripProtocol = (url: string) => url.replace(/^https?:\/\//, '');

export const WALLETS: Record<WalletId, WalletMeta> = {
  browser: {
    id: 'browser',
    name: 'Browser Wallet',
    label: 'Browser Wallet',
    icon: WALLET_ICONS.browser,
    rdns: [],
  },
  metamask: {
    id: 'metamask',
    name: 'MetaMask',
    label: 'MetaMask',
    icon: WALLET_ICONS.metamask,
    rdns: ['io.metamask', 'io.metamask.flask'],
    downloads: {
      chrome: 'https://chrome.google.com/webstore/detail/metamask/nkbihfbeogaeaoehlefnkodbefgpgknn',
      edge: 'https://microsoftedge.microsoft.com/addons/detail/metamask/ejbalbakoplchlghecdalmeeeajnimhm',
      firefox: 'https://addons.mozilla.org/firefox/addon/ether-metamask',
      opera: 'https://addons.opera.com/extensions/details/metamask-10',
      ios: 'https://apps.apple.com/us/app/metamask/id1438144202',
      android: 'https://play.google.com/store/apps/details?id=io.metamask',
      site: 'https://metamask.io/download',
    },
    openInApp: (url) => `https://metamask.app.link/dapp/${stripProtocol(url)}`,
  },
  okx: {
    id: 'okx',
    name: 'OKX Wallet',
    label: 'OKX Wallet',
    icon: WALLET_ICONS.okx,
    rdns: ['com.okex.wallet'],
    downloads: {
      chrome: 'https://chrome.google.com/webstore/detail/okx-wallet/mcohilncbfahbmgdjkbpemcciiolgcge',
      edge: 'https://microsoftedge.microsoft.com/addons/detail/okx-wallet/pbpjkcldjiffchgbbndmhojiacbgflha',
      firefox: 'https://addons.mozilla.org/firefox/addon/okexwallet/',
      ios: 'https://itunes.apple.com/app/id1327268470?mt=8',
      android: 'https://play.google.com/store/apps/details?id=com.okinc.okex.gp',
      site: 'https://okx.com/download',
    },
    // OKX's universal link: opens the app's DApp browser, or the download page when the app is missing.
    openInApp: (url) =>
      `https://www.okx.com/download?deeplink=${encodeURIComponent(`okx://wallet/dapp/url?dappUrl=${encodeURIComponent(url)}`)}`,
  },
  coinbase: {
    id: 'coinbase',
    name: 'Coinbase Wallet',
    label: 'Coinbase',
    icon: WALLET_ICONS.coinbase,
    rdns: ['com.coinbase.wallet'],
    downloads: {
      chrome: 'https://chrome.google.com/webstore/detail/coinbase-wallet-extension/hnfanknocfeofbddgcijnmhnfnkdnaad',
      ios: 'https://apps.apple.com/us/app/coinbase-wallet-store-crypto/id1278383455',
      android: 'https://play.google.com/store/apps/details?id=org.toshi',
      site: 'https://coinbase.com/wallet/downloads',
    },
  },
  rabby: {
    id: 'rabby',
    name: 'Rabby Wallet',
    label: 'Rabby',
    icon: WALLET_ICONS.rabby,
    rdns: ['io.rabby'],
    downloads: {
      chrome: 'https://chrome.google.com/webstore/detail/rabby-wallet/acmacodkjbdgmoleebolmdjonilkdbch',
      site: 'https://rabby.io',
    },
  },
  trust: {
    id: 'trust',
    name: 'Trust Wallet',
    label: 'Trust Wallet',
    icon: WALLET_ICONS.trust,
    rdns: ['com.trustwallet.app'],
    downloads: {
      chrome: 'https://chrome.google.com/webstore/detail/trust-wallet/egjidjbpglichdcondbcbdnbeeppgdph',
      ios: 'https://apps.apple.com/us/app/trust-crypto-bitcoin-wallet/id1288339409',
      android: 'https://play.google.com/store/apps/details?id=com.wallet.crypto.trustapp',
      site: 'https://trustwallet.com/download',
    },
    openInApp: (url) => `https://link.trustwallet.com/open_url?coin_id=60&url=${encodeURIComponent(url)}`,
  },
  walletconnect: {
    id: 'walletconnect',
    name: 'WalletConnect',
    label: 'WalletConnect',
    icon: WALLET_ICONS.walletconnect,
    rdns: [],
  },
};

/**
 * Every supported wallet, always shown in this order on every screen size, installed or not.
 * A wallet that isn't in this browser still gets a tile: on a phone it opens the wallet's app,
 * on desktop it offers the extension. WalletConnect and any other wallet the browser announces
 * are added after these by useWalletOptions.
 */
export const PRIMARY_WALLETS: WalletId[] = ['browser', 'metamask', 'okx', 'coinbase', 'rabby', 'trust'];
/** Listed under Get a Wallet. */
export const GET_WALLETS: WalletId[] = ['metamask', 'okx', 'coinbase', 'rabby', 'trust'];

export type Platform = 'ios' | 'android' | 'desktop';

export function detectPlatform(): Platform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ios';
  if (/Android/i.test(ua)) return 'android';
  return 'desktop';
}

/** The best download link for this browser or phone. */
export function downloadUrl(meta: WalletMeta, platform: Platform = detectPlatform()): string | undefined {
  const d = meta.downloads;
  if (!d) return undefined;
  if (platform === 'ios') return d.ios ?? d.site;
  if (platform === 'android') return d.android ?? d.site;
  const ua = typeof navigator === 'undefined' ? '' : navigator.userAgent;
  if (/Edg\//.test(ua)) return d.edge ?? d.chrome ?? d.site;
  if (/OPR\//.test(ua)) return d.opera ?? d.chrome ?? d.site;
  if (/Firefox\//.test(ua)) return d.firefox ?? d.site;
  if (/Chrome\//.test(ua)) return d.chrome ?? d.site;
  return d.site;
}
