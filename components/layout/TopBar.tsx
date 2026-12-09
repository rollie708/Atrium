'use client';

import { useAccountModal } from '@rainbow-me/rainbowkit';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { KillSwitch } from '@/components/shared/KillSwitch';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { TONE_TEXT } from '@/components/ui/Badge';
import { IconMenu } from '@/components/ui/Icons';
import { LogoMark } from '@/components/ui/Logo';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import { fmtUsd, fmtUsdCompact, shortAddress } from '@/lib/format';
import { ease } from '@/lib/motion';
import { riskLabel } from '@/lib/risk';
import { useAtriumStore } from '@/store/useAtriumStore';

function RiskScore({ score, compact = false }: { score: number; compact?: boolean }) {
  const { label, tone } = riskLabel(score);
  const segments = 10;
  const filled = Math.round((score / 100) * segments);
  return (
    <div className="flex items-center gap-2.5">
      <AnimatedNumber
        value={score}
        format={(v) => String(Math.round(v))}
        polarity="up-bad"
        className="text-[15px] font-medium text-ink"
      />
      {!compact && (
        <span className="hidden items-end gap-[2px] xl:flex" aria-hidden>
          {Array.from({ length: segments }, (_, i) => (
            <span key={i} className="relative h-3 w-[3px] overflow-hidden rounded-[1px] bg-line-strong">
              {/* Filled segments grow up from the baseline in sequence; colour follows the score's tone. */}
              <motion.span
                className={cn('absolute inset-0 origin-bottom', tone === 'success' ? 'bg-primary' : 'bg-ink')}
                initial={false}
                animate={{ scaleY: i < filled ? 1 : 0 }}
                transition={{ duration: 0.45, delay: i * 0.025, ease }}
              />
            </span>
          ))}
        </span>
      )}
      <span className={cn('text-[13px] font-semibold', TONE_TEXT[tone])}>{label}</span>
    </div>
  );
}

function WalletChip() {
  const address = useAtriumStore((s) => s.address);
  const source = useAtriumStore((s) => s.source);
  const { openAccountModal } = useAccountModal();
  const content = (
    <>
      <span className="relative flex size-5 shrink-0 items-center justify-center rounded-full bg-primary-soft" aria-hidden>
        <span className="size-2 rounded-full bg-primary" />
      </span>
      <span className="font-mono text-[12.5px] text-ink">{shortAddress(address)}</span>
    </>
  );
  const cls =
    'hidden h-9 items-center gap-2 rounded-lg border border-line bg-surface pl-2 pr-3 shadow-panel transition-colors hover:border-line-strong sm:inline-flex';
  if (source === 'wallet' && openAccountModal) {
    return (
      <button type="button" onClick={openAccountModal} className={cls} aria-label="Wallet account">
        {content}
      </button>
    );
  }
  return (
    <Link href="/app/settings" className={cls} aria-label="Connected account settings">
      {content}
    </Link>
  );
}

export function TopBar({ onMenu }: { onMenu: () => void }) {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const equity = useAtriumStore((s) => s.portfolio.totalEquity);
  const score = useAtriumStore((s) => s.portfolio.riskScore);

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-surface/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-6 lg:px-10">
        <button
          type="button"
          onClick={onMenu}
          aria-label="Open navigation"
          className="-ml-3 flex size-11 items-center justify-center rounded-md text-muted transition-colors hover:text-ink lg:hidden"
        >
          <IconMenu size={20} />
        </button>
        <Link href="/app" className="-ml-1 flex size-11 items-center justify-center rounded-md lg:hidden" aria-label="Overview">
          <LogoMark size={24} />
        </Link>

        <div className="hidden items-center sm:flex">
          <div className="pr-6">
            <p className="text-[12px] leading-4 text-faint">Total equity</p>
            {ready ? (
              <AnimatedNumber value={equity} format={(v) => fmtUsd(v)} className="text-[16px] font-semibold text-ink" />
            ) : (
              <Skeleton className="mt-1 h-4 w-28" />
            )}
          </div>
          <div className="h-8 w-px bg-line" />
          <div className="pl-6">
            <p className="text-[12px] leading-4 text-faint">Risk score</p>
            {ready ? <RiskScore score={score} /> : <Skeleton className="mt-1 h-4 w-24" />}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <WalletChip />
          <div className="hidden sm:block">
            <KillSwitch />
          </div>
          <div className="sm:hidden">
            <KillSwitch compact />
          </div>
        </div>
      </div>

      {/* Mobile summary row */}
      <div className="flex items-center justify-between border-t border-line px-4 py-2.5 sm:hidden">
        <div>
          <p className="text-[12px] text-faint">Total equity</p>
          {ready ? (
            <AnimatedNumber value={equity} format={(v) => fmtUsdCompact(v)} className="text-[14px] font-medium" />
          ) : (
            <Skeleton className="mt-1 h-4 w-20" />
          )}
        </div>
        <div className="text-right">
          <p className="text-[12px] text-faint">Risk score</p>
          {ready ? <RiskScore score={score} compact /> : <Skeleton className="ml-auto mt-1 h-4 w-20" />}
        </div>
      </div>
    </header>
  );
}
