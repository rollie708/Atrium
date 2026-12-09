'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useId, useMemo, useState, type ReactNode } from 'react';
import { ChainBadge } from '@/components/shared/ChainBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import { PnlText, SideTag } from '@/components/shared/Figures';
import { RiskIndicator } from '@/components/shared/RiskIndicator';
import { IconArrowDown, IconArrowUp, IconChevronDown, IconSort } from '@/components/ui/Icons';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import { fmtLeverage, fmtSize, fmtUsdCompact } from '@/lib/format';
import { ease, expand, springLayout } from '@/lib/motion';
import { adverseFunding, checkPosition, leverageOf, liqDistance, notional, pnl, pnlPct, ruleExposure } from '@/lib/risk';
import type { Position, RuleStatus } from '@/lib/types';
import { useAtriumStore } from '@/store/useAtriumStore';
import { FundingCell, LiqCell, PositionDetail, PositionRow, type PositionView } from './PositionRow';

type SortKey = 'chain' | 'symbol' | 'side' | 'notional' | 'leverage' | 'liq' | 'funding' | 'pnl' | 'risk';
type SortDir = 'asc' | 'desc';

const COLUMNS: { key: SortKey; label: string; align: 'left' | 'right' }[] = [
  { key: 'chain', label: 'Chain', align: 'left' },
  { key: 'symbol', label: 'Pair', align: 'left' },
  { key: 'side', label: 'Side', align: 'left' },
  { key: 'notional', label: 'Size', align: 'right' },
  { key: 'leverage', label: 'Leverage', align: 'right' },
  { key: 'liq', label: 'Liq. distance', align: 'right' },
  { key: 'funding', label: 'Funding 1h', align: 'right' },
  { key: 'pnl', label: 'PnL', align: 'right' },
  { key: 'risk', label: 'Risk', align: 'left' },
];

const STATUS_RANK = { within: 0, approaching: 1, breached: 2 } as const;

function sortValue(v: PositionView, key: SortKey): number | string {
  const p = v.p;
  switch (key) {
    case 'chain':
      return p.chain;
    case 'symbol':
      return p.symbol;
    case 'side':
      return p.kind === 'spot' ? 'spot' : p.side;
    case 'notional':
      return notional(p);
    case 'leverage':
      return leverageOf(p);
    case 'liq':
      return liqDistance(p) ?? 999;
    case 'funding':
      return adverseFunding(p) ?? -1;
    case 'pnl':
      return pnl(p);
    case 'risk': {
      const u = Math.max(v.check.leverageUtil, v.check.sizeUtil, v.check.liqUtil, v.check.fundingUtil);
      return (v.alert?.status === 'pending' ? 3 : STATUS_RANK[v.check.status]) * 10 + u;
    }
  }
}

function PositionCard({
  view,
  expanded,
  onToggle,
  expandable,
  allPositions,
  indicatorId,
}: {
  view: PositionView;
  expanded: boolean;
  onToggle: () => void;
  expandable: boolean;
  allPositions: Position[];
  indicatorId?: string;
}) {
  const { p, check, alert } = view;
  const status: RuleStatus =
    alert?.status === 'pending' ? (alert.severity === 'advisory' ? 'approaching' : 'breached') : check.status;
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-[15px] font-medium text-ink">{p.symbol}</span>
            <SideTag side={p.side} kind={p.kind} />
          </div>
          <ChainBadge chain={p.chain} className="mt-1" />
        </div>
        <div className="text-right">
          <PnlText value={pnl(p)} decimals={0} className="text-[14px]" />
          <div className="mt-1">
            <RiskIndicator status={status} compact label={alert?.status === 'pending' ? 'Action' : undefined} />
          </div>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-3 text-[13px]">
        <div>
          <dt className="text-[12px] text-faint">Size</dt>
          <dd className="mt-0.5 tabular-nums text-ink">{fmtUsdCompact(notional(p))}</dd>
          <dd className="text-[12px] tabular-nums text-faint">
            {fmtSize(p.size, p.asset)} {p.asset}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] text-faint">{p.kind === 'perp' ? 'Leverage' : 'Return'}</dt>
          <dd className="mt-0.5 tabular-nums text-ink">
            {p.kind === 'perp' ? fmtLeverage(leverageOf(p)) : `${pnlPct(p) >= 0 ? '+' : ''}${pnlPct(p).toFixed(1)}%`}
          </dd>
        </div>
        <div>
          <dt className="text-[12px] text-faint">{p.kind === 'perp' ? 'Liq. / Funding' : 'Funding'}</dt>
          <dd className="mt-0.5">
            {p.kind === 'perp' ? <LiqCell p={p} util={check.liqUtil} /> : <span className="text-faint">—</span>}
          </dd>
          {p.kind === 'perp' && (
            <dd className="text-[12px]">
              <FundingCell p={p} util={check.fundingUtil} />
            </dd>
          )}
        </div>
      </dl>
    </>
  );

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border bg-surface transition-colors',
        expanded ? 'border-line-strong' : 'border-line',
      )}
    >
      {expanded && indicatorId && (
        <motion.span
          layoutId={indicatorId}
          transition={springLayout}
          className="absolute inset-y-0 left-0 z-10 w-[3px] bg-primary"
          aria-hidden
        />
      )}
      {expandable ? (
        <button type="button" onClick={onToggle} aria-expanded={expanded} className="block w-full p-4 text-left">
          {body}
          <span className="mt-3 flex items-center gap-1 text-[12px] text-faint">
            <IconChevronDown size={14} className={cn('transition-transform', expanded && 'rotate-180')} />
            {expanded ? 'Hide detail' : 'Detail and suggested action'}
          </span>
        </button>
      ) : (
        <div className="p-4">{body}</div>
      )}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div variants={expand} initial="hidden" animate="show" exit="exit" className="border-t border-line">
            <PositionDetail view={view} allPositions={allPositions} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

interface PositionsTableProps {
  positions: Position[];
  compact?: boolean;
  empty?: ReactNode;
  /** Show only the first N rows after sorting */
  limit?: number;
}

export function PositionsTable({ positions, compact = false, empty, limit }: PositionsTableProps) {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const all = useAtriumStore((s) => s.positions);
  const rules = useAtriumStore((s) => s.rules);
  const alerts = useAtriumStore((s) => s.alerts);
  const equity = useAtriumStore((s) => s.portfolio.totalEquity);
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: compact ? 'risk' : 'notional', dir: 'desc' });
  const [expanded, setExpanded] = useState<string | null>(null);
  const expandable = !compact;
  const tableId = useId();

  const views = useMemo<PositionView[]>(() => {
    const list = positions.map((p) => ({
      p,
      check: checkPosition(p, all, rules, equity),
      alert: alerts.find((a) => a.positionId === p.id && a.status !== 'dismissed'),
      share: equity > 0 ? (ruleExposure(p, all) / equity) * 100 : 0,
    }));
    const dir = sort.dir === 'asc' ? 1 : -1;
    const sorted = list.sort((a, b) => {
      const va = sortValue(a, sort.key);
      const vb = sortValue(b, sort.key);
      if (typeof va === 'string' && typeof vb === 'string') return va.localeCompare(vb) * dir;
      return ((va as number) - (vb as number)) * dir;
    });
    return limit ? sorted.slice(0, limit) : sorted;
  }, [positions, all, rules, alerts, equity, sort, limit]);

  const onSort = (key: SortKey) => {
    if (compact) return;
    setSort((s) =>
      s.key === key ? { key, dir: s.dir === 'desc' ? 'asc' : 'desc' } : { key, dir: key === 'chain' || key === 'symbol' ? 'asc' : 'desc' },
    );
  };

  if (!ready) {
    return (
      <div className="space-y-px px-5 pb-5 sm:px-6">
        {Array.from({ length: compact ? 5 : 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-6 border-t border-line py-4">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-4 w-20" />
            <Skeleton className="hidden h-4 w-12 sm:block" />
            <Skeleton className="ml-auto h-4 w-20" />
            <Skeleton className="hidden h-4 w-16 md:block" />
            <Skeleton className="hidden h-4 w-20 md:block" />
          </div>
        ))}
      </div>
    );
  }

  if (!views.length) {
    return <>{empty ?? <EmptyState title="No positions" description="Positions appear here as soon as a connector syncs them." />}</>;
  }

  return (
    <>
      {/* Desktop */}
      <div className="hidden overflow-x-auto md:block">
        <table className={cn('w-full border-collapse', compact ? 'min-w-[860px]' : 'min-w-[920px]')}>
          <thead>
            <tr className="text-[12px] text-faint">
              {COLUMNS.map((c, i) => {
                const active = sort.key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    aria-sort={!compact && active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                    className={cn(
                      'h-10 whitespace-nowrap px-3 font-normal',
                      i === 0 && 'pl-5 sm:pl-6',
                      c.align === 'right' ? 'text-right' : 'text-left',
                    )}
                  >
                    {compact ? (
                      c.label
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSort(c.key)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded transition-colors hover:text-ink',
                          active ? 'text-ink' : '',
                          c.align === 'right' && 'flex-row-reverse',
                        )}
                      >
                        {c.label}
                        {active ? (
                          sort.dir === 'asc' ? (
                            <IconArrowUp size={12} />
                          ) : (
                            <IconArrowDown size={12} />
                          )
                        ) : (
                          <IconSort size={12} className="opacity-50" />
                        )}
                      </button>
                    )}
                  </th>
                );
              })}
              {expandable && (
                <th className="w-10 pr-4 sm:pr-5">
                  <span className="sr-only">Expand</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {views.map((v, i) => (
              <PositionRow
                key={v.p.id}
                view={v}
                index={i}
                expandable={expandable}
                expanded={expanded === v.p.id}
                onToggle={() => setExpanded((e) => (e === v.p.id ? null : v.p.id))}
                allPositions={all}
                indicatorId={`pos-active-${tableId}`}
              />
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile */}
      <ul className="space-y-2.5 px-3 pb-3 md:hidden">
        {views.map((v, i) => (
          <motion.li
            key={v.p.id}
            layout="position"
            transition={{ layout: springLayout }}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { delay: Math.min(i, 8) * 0.035, duration: 0.3, ease } }}
          >
            <PositionCard
              view={v}
              expandable={expandable}
              expanded={expanded === v.p.id}
              onToggle={() => setExpanded((e) => (e === v.p.id ? null : v.p.id))}
              allPositions={all}
              indicatorId={`pos-card-${tableId}`}
            />
          </motion.li>
        ))}
      </ul>
    </>
  );
}
