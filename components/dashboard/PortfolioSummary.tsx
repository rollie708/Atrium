'use client';

import { motion } from 'framer-motion';
import { useState } from 'react';
import { PnlText } from '@/components/shared/Figures';
import { MetricCard } from '@/components/shared/MetricCard';
import { Meter, RiskIndicator } from '@/components/shared/RiskIndicator';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { Skeleton } from '@/components/ui/Skeleton';
import { CHAIN_ORDER, CHAINS } from '@/lib/chains';
import { BLEED } from '@/components/ui/Panel';
import { cn } from '@/lib/cn';
import { fmtLeverage, fmtPct, fmtSignedUsd, fmtUsd, fmtUsdCompact } from '@/lib/format';
import { ease } from '@/lib/motion';
import type { Chain } from '@/lib/types';
import { useAtriumStore } from '@/store/useAtriumStore';

const BAY_BORDERS = [
  '',
  'border-b xl:border-r xl:border-b-0',
  'border-b sm:border-b-0 sm:border-r',
  '',
];

function ChainAllocation() {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const exposure = useAtriumStore((s) => s.portfolio.chainExposure);
  const gross = useAtriumStore((s) => s.portfolio.grossExposure);
  const limit = useAtriumStore((s) => s.rules.find((r) => r.id === 'chain-concentration')?.value ?? 75);
  const [hover, setHover] = useState<Chain | null>(null);
  const chains = CHAIN_ORDER.filter((c) => exposure[c] > 0);

  return (
    <div className="border-t border-line px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-[13px] text-muted">Gross exposure by chain</p>
        <p className="text-[12px] tabular-nums text-faint">Limit {fmtPct(limit, 0)} on any one chain</p>
      </div>
      {!ready ? (
        <Skeleton className="mt-3 h-2 w-full" />
      ) : (
        <>
          <div className="mt-3">
            {/* Segment widths change on every tick. `layout` turns each resize into a transform animation. */}
            <div className="flex h-2 w-full gap-[2px]" role="img" aria-label="Gross exposure by chain">
              {chains.map((c) => (
                <motion.div
                  key={c}
                  layout
                  transition={{ layout: { duration: 0.7, ease } }}
                  className={cn('h-full rounded-[2px] transition-opacity duration-300', hover && hover !== c && 'opacity-40')}
                  style={{ width: `${exposure[c]}%`, backgroundColor: CHAINS[c].color, minWidth: 3 }}
                  onMouseEnter={() => setHover(c)}
                  onMouseLeave={() => setHover(null)}
                />
              ))}
            </div>
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {chains.map((c) => (
              <li
                key={c}
                className={cn('flex items-center gap-2 text-[13px] transition-opacity', hover && hover !== c && 'opacity-50')}
                onMouseEnter={() => setHover(c)}
                onMouseLeave={() => setHover(null)}
              >
                <span className="size-2 rounded-[2px]" style={{ backgroundColor: CHAINS[c].color }} aria-hidden />
                <span className="text-muted">{CHAINS[c].name}</span>
                <span className="tabular-nums text-ink">{fmtPct(exposure[c], 1)}</span>
                <span className="tabular-nums text-faint">{fmtUsdCompact((exposure[c] / 100) * gross)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function PortfolioSummary() {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const p = useAtriumStore((s) => s.portfolio);
  const perps = useAtriumStore((s) => s.positions.filter((x) => x.kind === 'perp').length);
  const daily = useAtriumStore((s) => s.evaluations?.['max-daily-loss']);
  const loading = !ready;
  const dailyPct = p.startOfDayEquity ? (p.dailyPnl / p.startOfDayEquity) * 100 : 0;

  return (
    <section aria-label="Portfolio summary" className={cn('overflow-hidden rounded-[14px] border border-line bg-surface shadow-panel', BLEED)}>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[minmax(0,1.35fr)_repeat(3,minmax(0,1fr))]">
        <MetricCard
          accent
          className="border-0"
          loading={loading}
          label="Total equity"
          value={<AnimatedNumber value={p.totalEquity} format={(v) => fmtUsd(v)} surface="teal" />}
          sub={
            <span className="font-medium">
              <PnlText value={p.dailyPnl} pct={dailyPct} decimals={0} plain /> today
            </span>
          }
        />
        <MetricCard
          className={cn('border-line', BAY_BORDERS[1])}
          loading={loading}
          label="Unrealized PnL"
          value={
            <AnimatedNumber
              value={p.unrealizedPnl}
              format={(v) => fmtSignedUsd(v)}
              className={cn('transition-colors duration-500', p.unrealizedPnl >= 0 ? 'text-primary-strong' : 'text-ink')}
            />
          }
          sub={`Across ${perps} perp positions`}
        />
        <MetricCard
          className={cn('border-line', BAY_BORDERS[2])}
          loading={loading}
          label="Portfolio leverage"
          value={<AnimatedNumber value={p.portfolioLeverage} format={(v) => fmtLeverage(v)} polarity="up-bad" />}
          sub={`${fmtUsdCompact(p.grossExposure)} gross on ${fmtUsdCompact(p.totalEquity)} equity`}
        />
        <MetricCard
          className={cn('border-line', BAY_BORDERS[3])}
          loading={loading}
          label="Daily loss vs limit"
          value={
            <span className="flex items-baseline gap-2">
              <AnimatedNumber value={p.dailyLossPercent} format={(v) => fmtPct(v)} polarity="up-bad" />
              <span className="text-[15px] font-normal tracking-normal text-faint">of {fmtPct(p.dailyLossLimit)}</span>
            </span>
          }
          sub={daily ? <RiskIndicator status={daily.status} compact /> : undefined}
          footer={daily ? <Meter utilization={daily.utilization} status={daily.status} /> : undefined}
        />
      </div>
      <ChainAllocation />
    </section>
  );
}
