'use client';

import { motion } from 'framer-motion';
import { useMemo, type ReactNode } from 'react';
import { EmptyState } from '@/components/shared/EmptyState';
import { PnlText } from '@/components/shared/Figures';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/Button';
import { BLEED } from '@/components/ui/Panel';
import { SegmentedControl, type SegmentOption } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { CHAIN_ORDER, CHAINS } from '@/lib/chains';
import { cn } from '@/lib/cn';
import { fmtUsdCompact } from '@/lib/format';
import { fadeRise, stagger } from '@/lib/motion';
import { checkPosition, delta, notional, pnl } from '@/lib/risk';
import type { ChainFilter } from '@/lib/types';
import { useAtriumStore } from '@/store/useAtriumStore';
import { PositionsTable } from './PositionsTable';

/** One cell of the summary strip: label over a large tabular figure. */
function Stat({ label, children, loading }: { label: string; children: ReactNode; loading: boolean }) {
  return (
    <div className="min-w-0 bg-surface px-4 py-4 sm:px-5">
      <p className="text-[12px] text-faint">{label}</p>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-24" />
      ) : (
        <div className="mt-1 text-[22px] font-semibold leading-tight tracking-[-0.03em] tabular-nums text-ink sm:text-[26px]">{children}</div>
      )}
    </div>
  );
}

export function PositionsView() {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const positions = useAtriumStore((s) => s.positions);
  const rules = useAtriumStore((s) => s.rules);
  const equity = useAtriumStore((s) => s.portfolio.totalEquity);
  const selected = useAtriumStore((s) => s.selectedChain);
  const setSelected = useAtriumStore((s) => s.setSelectedChain);

  const filtered = useMemo(
    () => (selected === 'all' ? positions : positions.filter((p) => p.chain === selected)),
    [positions, selected],
  );

  const stats = useMemo(() => {
    const gross = filtered.reduce((s, p) => s + notional(p), 0);
    const net = filtered.reduce((s, p) => s + delta(p), 0);
    const upnl = filtered.reduce((s, p) => s + pnl(p), 0);
    const flagged = filtered.filter((p) => checkPosition(p, positions, rules, equity).status !== 'within').length;
    return { gross, net, upnl, flagged };
  }, [filtered, positions, rules, equity]);

  const options: SegmentOption<ChainFilter>[] = [
    { value: 'all', label: 'All chains', count: positions.length },
    ...CHAIN_ORDER.map((c) => ({
      value: c as ChainFilter,
      label: CHAINS[c].name,
      count: positions.filter((p) => p.chain === c).length,
      dot: CHAINS[c].color,
    })),
  ];

  return (
    <>
      <PageHeader
        title="Positions"
        description="Every position across every connector, normalized into one book. Select a row for detail and the agent's suggestion."
      />
      <motion.div variants={stagger(0.06)} initial="hidden" animate="show" className="space-y-5">
        {/* Summary of whatever the filter shows, as one segmented strip. */}
        <motion.div variants={fadeRise} className={cn('overflow-hidden rounded-[14px] border border-line', BLEED)}>
          <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
            <Stat label="Gross" loading={!ready}>
              {fmtUsdCompact(stats.gross)}
            </Stat>
            <Stat label="Net delta" loading={!ready}>
              {fmtUsdCompact(stats.net)}
            </Stat>
            <Stat label="Unrealized" loading={!ready}>
              <PnlText value={stats.upnl} decimals={0} />
            </Stat>
            <Stat label="Need attention" loading={!ready}>
              <span className="text-ink">{stats.flagged}</span>
              <span className="ml-1.5 text-[14px] font-normal tracking-normal text-faint">of {filtered.length}</span>
            </Stat>
          </div>
        </motion.div>
        <motion.div variants={fadeRise}>
          <SegmentedControl label="Filter by chain" options={options} value={selected} onChange={setSelected} className="w-fit" />
        </motion.div>
        <motion.section variants={fadeRise} className={cn('rounded-[14px] border border-line bg-surface pt-1 md:pt-0', BLEED)}>
          <PositionsTable
            key={selected}
            positions={filtered}
            empty={
              <EmptyState
                title={`No positions on ${selected === 'all' ? 'any chain' : CHAINS[selected].name}`}
                description="Balances and positions appear here within seconds of the connector seeing them."
                action={
                  selected !== 'all' ? (
                    <Button size="sm" onClick={() => setSelected('all')}>
                      Show all chains
                    </Button>
                  ) : undefined
                }
              />
            }
          />
        </motion.section>
      </motion.div>
    </>
  );
}
