'use client';

import { ConnectButton } from '@rainbow-me/rainbowkit';
import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';
import { useAccount } from 'wagmi';
import { ChainBadge } from '@/components/shared/ChainBadge';
import { Magnetic } from '@/components/motion/Magnetic';
import { MaskLines } from '@/components/site/Reveal';
import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Icons';
import { Logo, LogoMark } from '@/components/ui/Logo';
import { CHAIN_ORDER } from '@/lib/chains';
import { cn } from '@/lib/cn';
import { DEMO_ADDRESS } from '@/lib/mock-data';
import { ease } from '@/lib/motion';
import { KNOWN_WALLETS, useDetectedWallets } from '@/lib/walletDetect';
import { useAtriumStore } from '@/store/useAtriumStore';
import { AppShell } from './AppShell';
import { ShellSkeleton } from './ShellSkeleton';

const READS: Record<string, string> = {
  hyperliquid: 'Perps, margin, hourly funding',
  solana: 'SPL token balances',
  ethereum: 'ERC-20 balances',
  base: 'ERC-20 balances',
};

const STEPS = [
  'Atrium reads your address and the positions it holds. Nothing is signed.',
  'Trading on Hyperliquid is enabled separately, through an API wallet that cannot withdraw.',
  'Disconnect at any time from Settings or your wallet.',
];

// The static preview runs inside a sandboxed frame that some wallet extensions cannot reach.
const STATIC_HOST = process.env.NEXT_PUBLIC_STATIC_PREVIEW === 'true';

/** Which of the supported wallets this browser has, shown before the modal opens. */
function WalletStatus() {
  const detected = useDetectedWallets();
  const others = detected.filter((w) => !KNOWN_WALLETS.some((k) => k.id === w.id) && w.id !== 'injected');
  const found = KNOWN_WALLETS.filter((k) => detected.some((w) => w.id === k.id)).map((k) => k.name);
  const names = [...found, ...others.map((w) => w.name)];
  const anyInjected = detected.length > 0;

  return (
    <div className="mt-6 overflow-hidden rounded-[14px] border border-line bg-surface">
      <p className="flex items-start gap-2.5 border-b border-line px-4 py-3 text-[13px] leading-5">
        <span
          className={cn('mt-1.5 size-2 shrink-0', anyInjected ? 'rounded-full bg-primary' : 'rounded-full border border-faint')}
          aria-hidden
        />
        {names.length ? (
          <span className="text-ink">
            Found in this browser: <span className="font-semibold">{names.join(', ')}</span>
          </span>
        ) : anyInjected ? (
          <span className="text-ink">A browser wallet is available.</span>
        ) : (
          <span className="text-muted">
            {STATIC_HOST
              ? 'No wallet extension can reach this preview. Extensions often cannot inject into a page shown inside another site; your deployed Atrium connects normally.'
              : 'No browser wallet found. Connect a mobile wallet with WalletConnect, or use Coinbase Wallet.'}
          </span>
        )}
      </p>
      <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3" aria-label="Supported wallets">
        {[...KNOWN_WALLETS.map((k) => ({ id: k.id, name: k.name })), { id: 'walletconnect', name: 'WalletConnect' }].map((w) => {
          const on = detected.some((d) => d.id === w.id);
          return (
            <li key={w.id} className="flex items-center gap-2 bg-surface px-4 py-2.5 text-[13px]">
              <span className={cn('size-1.5 shrink-0 rounded-full', on ? 'bg-primary' : 'bg-line-strong')} aria-hidden />
              <span className={on ? 'font-medium text-ink' : 'text-muted'}>{w.name}</span>
              {on && <span className="sr-only">(detected)</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ConnectScreen() {
  const { status } = useAccount();
  const connectWallet = useAtriumStore((s) => s.connectWallet);
  const waiting = status === 'connecting' || status === 'reconnecting';

  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-[1.05fr_1fr]">
      <div className="flex flex-col px-5 sm:px-10 lg:px-14">
        <header className="flex h-20 items-center justify-between">
          <Link href="/" className="tap relative rounded-md" aria-label="Atrium home">
            <Logo />
          </Link>
          <Link href="/architecture" className="link-draw tap relative text-[13px] font-medium text-muted hover:text-ink">
            How Atrium is built
          </Link>
        </header>
        <main className="flex flex-1 items-center pb-16 pt-6">
          <div className="w-full max-w-[520px]">
            <h1 className="display text-[44px] text-ink sm:text-[64px]">
              <MaskLines by="word" lines={['Connect', 'your wallet.']} delay={0.1} lineClassName={(i) => (i === 1 ? 'text-primary' : undefined)} />
            </h1>
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.35, ease }}>
              <p className="mt-6 max-w-md text-[17px] leading-[1.6] text-muted">
                Atrium builds one book from every chain you hold positions on, and keeps it inside the limits you set.
              </p>
              <div className="mt-9 space-y-3">
                <ConnectButton.Custom>
                  {({ openConnectModal, mounted, connectModalOpen }) => (
                    <Magnetic className="w-full" max={6} strength={0.15}>
                      <Button
                        variant="primary"
                        size="xl"
                        className="w-full uppercase tracking-[0.06em]"
                        disabled={!mounted}
                        onClick={openConnectModal}
                      >
                        {waiting || connectModalOpen ? (
                          <>
                            <Spinner size={18} />
                            Waiting for your wallet
                          </>
                        ) : (
                          'Connect wallet'
                        )}
                      </Button>
                    </Magnetic>
                  )}
                </ConnectButton.Custom>
                {STATIC_HOST && (
                  <Button variant="ghost" size="md" className="w-full" onClick={() => connectWallet(DEMO_ADDRESS, 'demo')}>
                    Continue with a sample address
                  </Button>
                )}
              </div>
              <WalletStatus />
              <ol className="mt-10 space-y-3 border-t border-line pt-6">
                {STEPS.map((s, i) => (
                  <li key={s} className="flex gap-4 text-[14px] leading-[1.55] text-muted">
                    <span className="w-4 shrink-0 font-semibold tabular-nums text-primary-strong">{i + 1}</span>
                    {s}
                  </li>
                ))}
              </ol>
            </motion.div>
          </div>
        </main>
      </div>

      <aside aria-label="What Atrium reads" className="relative hidden overflow-hidden bg-primary lg:flex lg:flex-col lg:justify-between lg:p-14">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.9, delay: 0.15, ease }}>
          <LogoMark size={150} className="text-white" />
        </motion.div>
        <div
          className="pointer-events-none absolute -bottom-24 -right-20 opacity-[0.14]"
          aria-hidden
        >
          <LogoMark size={560} className="text-[#0a0a0a]" />
        </div>
        <motion.div
          className="relative"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3, ease }}
        >
          <p className="display max-w-[12ch] text-[56px] text-white">One book. Every chain.</p>
          <ul className="mt-10 max-w-md overflow-hidden rounded-[14px] border border-line bg-surface shadow-raised">
            {CHAIN_ORDER.map((c) => (
              <li key={c} className="flex items-center justify-between gap-4 border-b border-line px-5 py-3.5 last:border-b-0">
                <span>
                  <ChainBadge chain={c} strong />
                  {c === 'hyperliquid' && <span className="ml-4 mt-0.5 block text-[12px] font-medium text-primary-strong">Primary connector</span>}
                </span>
                <span className="text-right text-[13px] text-muted">{READS[c]}</span>
              </li>
            ))}
          </ul>
        </motion.div>
      </aside>
    </div>
  );
}

export function ConnectGate({ children }: { children: ReactNode }) {
  const hydrated = useAtriumStore((s) => s.hydrated);
  const isConnected = useAtriumStore((s) => s.isConnected);
  const router = useRouter();
  const pathname = usePathname();
  const previous = useRef<boolean | null>(null);

  // A fresh connection always lands on the dashboard.
  useEffect(() => {
    if (!hydrated) return;
    if (previous.current === false && isConnected && pathname !== '/app') router.replace('/app');
    previous.current = isConnected;
  }, [hydrated, isConnected, pathname, router]);

  if (!hydrated) return <ShellSkeleton />;

  return (
    <AnimatePresence mode="wait" initial={false}>
      {isConnected ? (
        <motion.div
          key="desk"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease }}
        >
          <AppShell>{children}</AppShell>
        </motion.div>
      ) : (
        <motion.div
          key="connect"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease }}
        >
          <ConnectScreen />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
