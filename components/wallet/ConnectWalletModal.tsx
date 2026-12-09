'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useAccount, useConnect } from 'wagmi';
import { cn } from '@/lib/cn';
import { requestWallets } from '@/lib/walletDetect';
import { detectPlatform, downloadUrl, GET_WALLETS, WALLETS, type Platform } from '@/lib/wallets';
import { closeWalletModal, useWalletModal } from './walletModalStore';
import { useWalletOptions, type WalletOption } from './useWalletOptions';

/*
 * Atrium's connect modal. Layout and measurements follow RainbowKit's phone sheet:
 * a header and wallet row on a lighter band, a hairline, then "What is a Wallet?" and two outlined buttons.
 * Phones get a bottom sheet; wider screens get the same card centred.
 */

const LEARN_MORE_URL = 'https://ethereum.org/en/wallets/';
const SHEET_EASE = [0.32, 0.72, 0, 1] as const;

type Reason = 'declined' | 'busy' | 'missing' | 'failed';
type Panel =
  | { kind: 'intro' }
  | { kind: 'connecting'; option: WalletOption }
  | { kind: 'error'; option: WalletOption; reason: Reason }
  | { kind: 'install'; option: WalletOption }
  | { kind: 'opening'; option: WalletOption }
  | { kind: 'no-wallet' };

function errorReason(e: unknown): Reason | 'connected' {
  const err = e as { code?: number; name?: string; cause?: { code?: number } } | null;
  const code = err?.code ?? err?.cause?.code;
  if (err?.name === 'ConnectorAlreadyConnectedError') return 'connected';
  if (code === 4001 || err?.name === 'UserRejectedRequestError') return 'declined';
  if (code === -32002 || err?.name === 'ResourceUnavailableRpcError') return 'busy';
  if (err?.name === 'ProviderNotFoundError') return 'missing';
  return 'failed';
}

/* ---------- small parts ---------- */

function CloseButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Close"
      className="tap relative flex size-[30px] items-center justify-center rounded-full bg-[#363636] text-[#A3A3A3] outline-none transition-[transform,color] duration-150 hover:scale-110 hover:text-[#F5F5F5] focus-visible:ring-2 focus-visible:ring-[#0D9488] active:scale-95"
    >
      <svg width="11.5" height="11.5" viewBox="0 0 12 12" fill="none" aria-hidden>
        <path d="M1.5 1.5l9 9M10.5 1.5l-9 9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Back"
      className="tap relative flex size-[30px] items-center justify-center rounded-full text-[#2DD4BF] outline-none transition-[transform,color] duration-150 hover:scale-110 hover:text-[#F5F5F5] focus-visible:ring-2 focus-visible:ring-[#0D9488] active:scale-95"
    >
      <svg width="11" height="18" viewBox="0 0 11 18" fill="none" aria-hidden>
        <path d="M9 2L2 9l7 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

const actionClass =
  'tap relative inline-flex items-center justify-center rounded-[10px] border border-white/[0.08] text-center font-bold text-[#2DD4BF] outline-none transition-[transform,color,border-color,background-color] duration-150 hover:scale-[1.025] hover:border-[#2DD4BF]/35 hover:bg-[#2DD4BF]/[0.06] focus-visible:ring-2 focus-visible:ring-[#0D9488] active:scale-[0.97]';

function Action({
  children,
  onClick,
  href,
  size = 'large',
}: {
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  size?: 'large' | 'small';
}) {
  const cls = cn(actionClass, size === 'large' ? 'px-6 py-2.5 text-[16px] leading-[19px]' : 'px-2.5 py-[5px] text-[14px] leading-[18px]');
  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer noopener" className={cls}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" onClick={onClick} className={cls}>
      {children}
    </button>
  );
}

/** The teal ring that runs around a wallet's logo while it is being asked to connect. */
function PendingRing() {
  return (
    <svg className="pointer-events-none absolute left-1/2 top-[-3px] -translate-x-1/2" width="86" height="86" viewBox="0 0 86 86" aria-hidden>
      <rect x="3" y="3" width="80" height="80" rx="23" fill="none" stroke="#0D9488" strokeWidth="4" strokeLinecap="round" className="wallet-snake" />
    </svg>
  );
}

function WalletTile({ option, pending, onSelect }: { option: WalletOption; pending: boolean; onSelect: () => void }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      data-wallet={option.key}
      aria-busy={pending || undefined}
      className="group flex w-[60px] shrink-0 flex-col items-center text-center outline-none"
    >
      <span className="relative flex pb-2 pt-2.5">
        {pending && <PendingRing />}
        <img
          src={option.icon}
          alt=""
          width={60}
          height={60}
          draggable={false}
          className="size-[60px] rounded-[13px] object-cover shadow-[0_2px_16px_rgba(0,0,0,0.16)] transition-transform duration-150 ease-out group-hover:scale-[1.06] group-focus-visible:ring-2 group-focus-visible:ring-[#0D9488] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[#242424] group-active:scale-95"
        />
      </span>
      <span className="flex w-[60px] justify-center">
        <span className="w-min min-w-[60px] text-[13px] font-medium leading-[17px] text-[#F5F5F5]">{option.label}</span>
      </span>
      {!option.connector && option.meta?.id !== 'browser' && <span className="sr-only">(not installed)</span>}
    </button>
  );
}

/* ---------- lower section ---------- */

function panelCopy(panel: Panel, platform: Platform): { title: string; body: string } {
  const phone = platform !== 'desktop';
  switch (panel.kind) {
    case 'intro':
      return {
        title: 'What is a Wallet?',
        body: 'A wallet is used to send, receive, store, and display digital assets. It’s also a new way to log in, without needing to create new accounts and passwords on every website.',
      };
    case 'connecting': {
      const { name, key } = panel.option;
      if (key === 'coinbase') return { title: 'Continue with Coinbase', body: 'Sign in or create a wallet in the Coinbase window, then approve the connection.' };
      if (key === 'walletconnect') return { title: 'Scan with your phone', body: 'Scan the QR code with a mobile wallet, then approve the connection there.' };
      return {
        title: `Waiting for ${name}`,
        body: phone
          ? `Approve the connection request in ${name}.`
          : `Approve the connection request in ${name}. If nothing appears, open ${name} from your browser’s toolbar.`,
      };
    }
    case 'error': {
      const { name } = panel.option;
      if (panel.reason === 'declined') return { title: 'Request declined', body: `The connection was declined in ${name}. Nothing was shared with Atrium.` };
      if (panel.reason === 'busy')
        return { title: `${name} has a request open`, body: `Open ${name} to approve or reject the request that’s already waiting, then try again.` };
      if (panel.reason === 'missing')
        return { title: `${name} isn’t available here`, body: `Atrium couldn’t reach ${name} from this page. Check that it’s installed and unlocked, then try again.` };
      return { title: 'Couldn’t connect', body: `${name} didn’t respond. Unlock it and try again.` };
    }
    case 'install': {
      const { name } = panel.option;
      if (phone)
        return { title: `${name} isn’t in this browser`, body: `Open this page in the ${name} app’s browser to connect, or get ${name} first.` };
      return { title: `${name} isn’t installed`, body: `Add the ${name} extension to this browser, then refresh this page to connect.` };
    }
    case 'opening': {
      const { name } = panel.option;
      return { title: `Opening ${name}`, body: `Atrium opens inside ${name}’s browser, where you can connect. Don’t have ${name} yet? Get it first.` };
    }
    case 'no-wallet':
      return phone
        ? {
            title: 'No wallet in this browser',
            body: 'Phone browsers don’t hold wallets. Tap MetaMask or OKX Wallet to open Atrium in the app, or use Coinbase.',
          }
        : {
            title: 'No browser wallet found',
            body: 'Add a wallet extension such as MetaMask or OKX Wallet, then refresh this page. Or connect with Coinbase.',
          };
  }
}

/* ---------- the sheet ---------- */

function Sheet({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  const attempt = useRef(0);
  const options = useWalletOptions();
  const { connectAsync } = useConnect();
  const { isConnected } = useAccount();
  const platform = useMemo(detectPlatform, []);
  const wide = useMemo(() => typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches, []);
  const [view, setView] = useState<'connect' | 'get'>('connect');
  const [panel, setPanel] = useState<Panel>({ kind: 'intro' });

  // Ask installed wallets to announce themselves again, in case one loaded after the page.
  useEffect(() => {
    requestWallets();
  }, []);

  // Any successful connection (including WalletConnect's own QR flow) closes the modal.
  useEffect(() => {
    if (isConnected) onClose();
  }, [isConnected, onClose]);

  // Escape, focus trap, scroll lock, focus restore.
  useEffect(() => {
    restoreRef.current = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && panelRef.current) {
        const nodes = panelRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), [href]');
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const t = window.setTimeout(() => panelRef.current?.focus(), 40);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(t);
      restoreRef.current?.focus?.();
    };
  }, [onClose]);

  const choose = useCallback(
    async (option: WalletOption) => {
      const n = ++attempt.current;
      if (!option.connector) {
        const meta = option.meta;
        if (meta?.id === 'browser' || !meta) return setPanel({ kind: 'no-wallet' });
        if (platform !== 'desktop' && meta.openInApp) {
          setPanel({ kind: 'opening', option });
          window.location.href = meta.openInApp(window.location.href);
          return;
        }
        return setPanel({ kind: 'install', option });
      }
      setPanel({ kind: 'connecting', option });
      try {
        await connectAsync({ connector: option.connector });
        if (n === attempt.current) onClose();
      } catch (e) {
        if (n !== attempt.current) return;
        const reason = errorReason(e);
        if (reason === 'connected') return onClose();
        // Closing WalletConnect's QR window is a choice, not an error.
        if (option.key === 'walletconnect' && reason === 'declined') return setPanel({ kind: 'intro' });
        setPanel({ kind: 'error', option, reason });
      }
    },
    [connectAsync, onClose, platform],
  );

  const back = () => {
    attempt.current++;
    setPanel({ kind: 'intro' });
  };

  const showGet = () => {
    attempt.current++;
    setPanel({ kind: 'intro' });
    setView('get');
  };

  const pendingKey = panel.kind === 'connecting' || panel.kind === 'opening' ? panel.option.key : null;
  const copy = panelCopy(panel, platform);

  const buttons = (() => {
    switch (panel.kind) {
      case 'intro':
        return (
          <>
            <Action onClick={showGet}>Get a Wallet</Action>
            <Action href={LEARN_MORE_URL}>Learn More</Action>
          </>
        );
      case 'connecting':
        return <Action onClick={back}>Cancel</Action>;
      case 'error':
        return (
          <>
            <Action onClick={() => choose(panel.option)}>Try again</Action>
            <Action onClick={back}>Back</Action>
          </>
        );
      case 'install': {
        const url = panel.option.meta ? downloadUrl(panel.option.meta, platform) : undefined;
        return (
          <>
            {url && <Action href={url}>Get {panel.option.label}</Action>}
            {platform === 'desktop' ? <Action onClick={() => window.location.reload()}>Refresh</Action> : <Action onClick={back}>Back</Action>}
          </>
        );
      }
      case 'opening': {
        const url = panel.option.meta ? downloadUrl(panel.option.meta, platform) : undefined;
        return (
          <>
            {url && <Action href={url}>Get {panel.option.label}</Action>}
            <Action onClick={back}>Back</Action>
          </>
        );
      }
      case 'no-wallet':
        return (
          <>
            <Action onClick={showGet}>Get a Wallet</Action>
            <Action onClick={back}>Back</Action>
          </>
        );
    }
  })();

  const getList = GET_WALLETS.map((id) => WALLETS[id]).filter((w) => {
    const url = downloadUrl(w, platform);
    return platform === 'desktop' ? !!url : !!(w.downloads?.ios || w.downloads?.android);
  });

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center md:items-center md:p-6">
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-[8px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25, ease: SHEET_EASE }}
        onClick={onClose}
      />
      <motion.div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        data-wallet-modal=""
        className="relative max-h-[calc(100dvh-16px)] w-full overflow-y-auto overscroll-contain rounded-t-[18px] bg-[#1A1A1A] pb-[calc(36px+env(safe-area-inset-bottom))] text-[#F5F5F5] shadow-[0_-12px_60px_rgba(0,0,0,0.45)] outline-none md:w-[400px] md:rounded-[18px] md:pb-9 md:shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)]"
        initial={wide ? { opacity: 0, y: 12, scale: 0.97 } : { y: '100%' }}
        animate={wide ? { opacity: 1, y: 0, scale: 1 } : { y: 0 }}
        exit={wide ? { opacity: 0, y: 8, scale: 0.98 } : { y: '100%' }}
        transition={{ duration: wide ? 0.24 : 0.42, ease: SHEET_EASE }}
      >
        <AnimatePresence mode="wait" initial={false}>
          {view === 'connect' ? (
            <motion.div
              key="connect"
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.18, ease: SHEET_EASE }}
            >
              <div className="bg-[#242424]">
                <div className="relative px-5 pb-[9px] pt-3.5">
                  <h2 id={titleId} className="mt-1 text-center text-[20px] font-bold leading-6 tracking-[-0.01em]">
                    Connect a Wallet
                  </h2>
                  <div className="absolute right-3.5 top-3.5 flex h-8 items-center">
                    <CloseButton onClick={onClose} />
                  </div>
                </div>
                {/* Four columns on every screen, wrapping into rows: every wallet stays in view, nothing scrolls sideways. */}
                <div className="grid grid-cols-[repeat(4,60px)] justify-between gap-y-3.5 px-5 pb-[18px] pt-1.5">
                  {options.map((o) => (
                    <WalletTile key={o.key} option={o} pending={pendingKey === o.key} onSelect={() => choose(o)} />
                  ))}
                </div>
              </div>
              <div className="h-px bg-[#333333]" />

              <div className="pt-8">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={panel.kind + ('option' in panel ? panel.option.key : '')}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: SHEET_EASE }}
                    aria-live="polite"
                  >
                    <div className="flex min-h-[108px] flex-col gap-2 px-8 text-center">
                      <h3 className="text-[16px] font-bold leading-5">{copy.title}</h3>
                      <p className="text-[16px] leading-[19.5px] text-[#A3A3A3]">{copy.body}</p>
                    </div>
                    <div className="flex justify-center gap-3.5 px-5 pt-8">{buttons}</div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="get"
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 12 }}
              transition={{ duration: 0.18, ease: SHEET_EASE }}
            >
              <div className="relative px-5 pb-2.5 pt-3.5">
                <div className="absolute left-2 top-3.5 flex h-8 items-center">
                  <BackButton onClick={() => setView('connect')} />
                </div>
                <h2 id={titleId} className="mt-1 text-center text-[20px] font-bold leading-6 tracking-[-0.01em]">
                  Get a Wallet
                </h2>
                <div className="absolute right-3.5 top-3.5 flex h-8 items-center">
                  <CloseButton onClick={onClose} />
                </div>
              </div>
              <ul className="mt-[5px] pt-3">
                {getList.map((w, i) => (
                  <li key={w.id} className="flex gap-4 px-5">
                    <img src={w.icon} alt="" width={48} height={48} className="size-12 shrink-0 rounded-[10px] border border-white/[0.08]" />
                    <div className="flex w-full flex-col">
                      <div className="flex h-12 items-center gap-3">
                        <span className="w-full text-[18px] font-bold leading-6">{w.name}</span>
                        <Action href={downloadUrl(w, platform)} size="small">
                          Get<span className="sr-only"> {w.name}</span>
                        </Action>
                      </div>
                      {i < getList.length - 1 && <div className="my-2.5 h-px bg-white/[0.06]" />}
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-11 flex flex-col gap-3 px-9 text-center">
                <h3 className="text-[16px] font-bold leading-5">Already have a wallet?</h3>
                <p className="text-[16px] leading-5 text-[#A3A3A3]">Go back and choose it from the list to connect.</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/** Mounted once in AppProviders; open it from anywhere with openWalletModal(). */
export function ConnectWalletModal() {
  const open = useWalletModal((s) => s.open);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(<AnimatePresence>{open && <Sheet key="wallet-modal" onClose={closeWalletModal} />}</AnimatePresence>, document.body);
}
