'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { useMemo, useRef } from 'react';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { BLEED } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { CHAINS } from '@/lib/chains';
import { cn } from '@/lib/cn';
import { fmtFunding, fmtPrice, fmtSignedPct, fmtUsdCompact } from '@/lib/format';
import { ease, staggerContainer } from '@/lib/motion';
import { notional } from '@/lib/risk';
import { seededPath } from '@/lib/series';
import type { Chain } from '@/lib/types';
import { useAtriumStore } from '@/store/useAtriumStore';

const POINTS = 49; // 24 hours at 30-minute steps

interface Market {
  asset: string;
  chain: Chain;
  kind: 'perp' | 'spot';
  price: number;
  funding: number | null;
  exposure: number;
}

function Spark({ values, up }: { values: number[]; up: boolean }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const d = values
    .map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * 100).toFixed(2)},${(2 + (1 - (v - min) / span) * 32).toFixed(2)}`)
    .join('');
  return (
    <svg viewBox="0 0 100 36" preserveAspectRatio="none" className="h-9 w-full" aria-hidden>
      <path
        d={d}
        fill="none"
        stroke={up ? '#0D9488' : 'var(--color-muted)'}
        strokeWidth={1.5}
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * The markets the book holds, as segmented cards: live mark, 24h change and path, hourly funding,
 * and how much of the book sits in each.
 */
export function MarketStrip({ className }: { className?: string }) {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const prices = useAtriumStore((s) => s.prices);
  const positions = useAtriumStore((s) => s.positions);

  const markets = useMemo<Market[]>(() => {
    const byAsset = new Map<string, Market>();
    for (const p of positions) {
      const m = byAsset.get(p.asset);
      const n = notional(p);
      if (!m) {
        byAsset.set(p.asset, {
          asset: p.asset,
          chain: p.chain,
          kind: p.kind,
          price: prices[p.asset]?.price ?? p.markPrice,
          funding: p.fundingRate,
          exposure: n,
        });
      } else {
        m.exposure += n;
        if (p.kind === 'perp') {
          m.kind = 'perp';
          m.chain = p.chain;
          m.funding = p.fundingRate;
        }
      }
    }
    return [...byAsset.values()].sort((a, b) => b.exposure - a.exposure).slice(0, 6);
  }, [positions, prices]);

  // Each market's 24h path is generated once from its first live price; the newest point stays live.
  const paths = useRef<Record<string, number[]>>({});
  for (const m of markets) {
    if (!paths.current[m.asset]) {
      const vol = (prices[m.asset]?.vol ?? 0.0008) * 3.2;
      paths.current[m.asset] = seededPath(`market:${m.asset}`, m.price, POINTS, vol);
    }
  }

  return (
    <section aria-label="Markets" className={cn('overflow-hidden rounded-[14px] border border-line bg-surface', BLEED, className)}>
      <header className="flex items-baseline justify-between gap-4 px-4 pb-4 pt-5 sm:px-6">
        <div>
          <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-ink">Markets</h2>
          <p className="mt-1 text-[13px] leading-5 text-muted">What the book holds, ordered by exposure. 24 hour change.</p>
        </div>
        <Link href="/app/positions" className="tap relative shrink-0 rounded-md px-2 py-1 text-[13px] text-muted transition-colors hover:text-ink">
          All positions
        </Link>
      </header>
      {!ready ? (
        <div className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="bg-surface p-4">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="mt-3 h-7 w-24" />
              <Skeleton className="mt-3 h-9 w-full" />
            </div>
          ))}
        </div>
      ) : (
        <motion.ul
          className="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-3 xl:grid-cols-6"
          variants={staggerContainer(0.05, 0.1)}
          initial="hidden"
          animate="show"
        >
          {markets.map((m) => {
            const base = paths.current[m.asset];
            const values = [...base.slice(0, -1), m.price];
            const change = (m.price / values[0] - 1) * 100;
            const up = change >= 0;
            return (
              <motion.li
                key={m.asset}
                variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } } }}
                className="flex min-w-0 flex-col bg-surface p-4 transition-colors duration-200 hover:bg-elevated"
              >
                <div className="flex items-center gap-2">
                  <span className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: CHAINS[m.chain].color }} aria-hidden />
                  <span className="text-[15px] font-semibold text-ink">{m.asset}</span>
                  <span className="text-[12px] text-faint">{m.kind === 'perp' ? 'Perp' : 'Spot'}</span>
                </div>
                <AnimatedNumber
                  value={m.price}
                  format={(v) => fmtPrice(v)}
                  className="mt-2 text-[22px] font-semibold leading-tight tracking-[-0.03em] text-ink"
                />
                <span className={cn('mt-0.5 text-[13px] font-semibold tabular-nums', up ? 'text-primary-strong' : 'text-ink')}>
                  {up ? '▲' : '▼'} {fmtSignedPct(change, 2)}
                </span>
                <div className="mt-3">
                  <Spark values={values} up={up} />
                </div>
                <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3 text-[12px]">
                  <div className="min-w-0">
                    <dt className="text-faint">Funding</dt>
                    <dd className="mt-0.5 truncate tabular-nums text-ink">{m.funding != null ? fmtFunding(m.funding) : '—'}</dd>
                  </div>
                  <div className="min-w-0 text-right">
                    <dt className="text-faint">Held</dt>
                    <dd className="mt-0.5 truncate tabular-nums text-ink">{fmtUsdCompact(m.exposure)}</dd>
                  </div>
                </dl>
              </motion.li>
            );
          })}
        </motion.ul>
      )}
    </section>
  );
}
