'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ChainBadge } from '@/components/shared/ChainBadge';
import { PnlText, SideTag } from '@/components/shared/Figures';
import { RiskIndicator, STATUS_LABEL } from '@/components/shared/RiskIndicator';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { IconChevronDown, Spinner } from '@/components/ui/Icons';
import { cn } from '@/lib/cn';
import {
  fmtFunding,
  fmtLeverage,
  fmtPct,
  fmtPrice,
  fmtRelative,
  fmtSignedPct,
  fmtSize,
  fmtUsd,
  fmtUsdCompact,
} from '@/lib/format';
import { expand, springLayout } from '@/lib/motion';
import {
  adverseFunding,
  fundingCostPerDay,
  hedgeRatio,
  leverageOf,
  liqDistance,
  notional,
  pnl,
  pnlPct,
  type PositionCheck,
} from '@/lib/risk';
import type { Alert, Position, RuleStatus } from '@/lib/types';
import { useAtriumStore } from '@/store/useAtriumStore';
import { toast } from '@/store/useToastStore';

export interface PositionView {
  p: Position;
  check: PositionCheck;
  alert?: Alert;
  share: number;
}

/** Breached values are inverted chips; approaching values are underlined; within is plain. */
const toneFor = (u: number) =>
  u > 1
    ? 'rounded-[4px] bg-ink px-1.5 py-0.5 font-medium text-on-ink'
    : u >= 0.8
      ? 'border-b-[1.5px] border-dashed border-ink pb-px text-ink'
      : 'text-ink';

export function LiqCell({ p, util }: { p: Position; util: number }) {
  const d = liqDistance(p);
  if (d == null) return <span className="text-faint">—</span>;
  const status: RuleStatus = util > 1 ? 'breached' : util >= 0.8 ? 'approaching' : 'within';
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className={cn('tabular-nums', toneFor(util))}>{fmtPct(d, 1)}</span>
      <span className="hidden h-1 w-10 overflow-hidden rounded-full bg-elevated xl:block" aria-hidden>
        <span
          className={cn(
            'block h-full rounded-full transition-[width] duration-700',
            status === 'breached' ? 'bg-ink' : status === 'approaching' ? 'bg-muted' : 'bg-primary',
          )}
          style={{ width: `${Math.min(100, (d / 40) * 100)}%` }}
        />
      </span>
    </span>
  );
}

export function FundingCell({ p, util }: { p: Position; util: number }) {
  if (p.fundingRate == null) return <span className="text-faint">—</span>;
  const paying = (adverseFunding(p) ?? 0) > 0;
  return (
    <span className="inline-flex flex-wrap items-baseline gap-x-1.5 tabular-nums">
      <span className={toneFor(util)}>{fmtFunding(p.fundingRate)}</span>
      <span className="text-[12px] text-faint">{paying ? 'pays' : 'earns'}</span>
    </span>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[12px] text-faint">{label}</dt>
      <dd className="mt-0.5 truncate text-[13.5px] tabular-nums text-ink">{value}</dd>
    </div>
  );
}

/** Expanded detail: the numbers behind the row and what the agent suggests. */
export function PositionDetail({ view, allPositions }: { view: PositionView; allPositions: Position[] }) {
  const { p, check, alert } = view;
  const approve = useAtriumStore((s) => s.approveAlert);
  const dismiss = useAtriumStore((s) => s.dismissAlert);
  const locked = useAtriumStore((s) => s.isKillSwitchActive);
  const cost = fundingCostPerDay(p);
  const spotHedge = p.kind === 'spot' ? hedgeRatio(p, allPositions) : 0;

  return (
    <div className="grid gap-6 px-4 py-5 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
        <Detail label="Entry" value={fmtPrice(p.entryPrice)} />
        <Detail label="Mark" value={fmtPrice(p.markPrice)} />
        <Detail label="Notional" value={fmtUsd(notional(p), 0)} />
        <Detail label="Share of equity" value={fmtPct(view.share, 1)} />
        {p.kind === 'perp' ? (
          <>
            <Detail label="Liq. price" value={p.liqPrice ? fmtPrice(p.liqPrice) : '—'} />
            <Detail label="Margin" value={fmtUsd(p.margin, 0)} />
            <Detail
              label="Funding per day"
              value={<span className={cost > 0 ? 'text-ink' : 'text-success'}>{cost > 0 ? fmtUsd(cost, 0) : `+${fmtUsd(-cost, 0)}`}</span>}
            />
            <Detail label="Unrealized" value={<PnlText value={pnl(p)} decimals={0} />} />
          </>
        ) : (
          <>
            <Detail label="Hedged" value={fmtPct(spotHedge * 100, 0)} />
            <Detail label="Cost basis" value={fmtUsd(p.entryPrice * p.size, 0)} />
            <Detail label="Unrealized" value={<PnlText value={pnl(p)} decimals={0} />} />
            <Detail
              label="Return"
              value={<span className={pnl(p) >= 0 ? 'text-success' : 'text-danger'}>{fmtSignedPct(pnlPct(p), 1)}</span>}
            />
          </>
        )}
        <Detail label="Opened" value={fmtRelative(p.openedAt)} />
        <Detail label="Venue" value={p.venue === 'Wallet' ? 'Self-custody' : p.venue} />
      </dl>

      <div className="rounded-xl border border-line bg-surface p-4 shadow-panel">
        <p className="text-[12px] text-faint">Agent assessment</p>
        {alert ? (
          <>
            <p className="mt-1.5 text-[15px] font-medium text-ink">{alert.title}</p>
            <p className="mt-1 text-[13px] leading-5 text-muted">{alert.summary}</p>
            <p className="mt-2 text-[12.5px] text-faint">{alert.action.detail}</p>
            <div className="mt-4 flex items-center gap-2">
              {alert.status === 'pending' ? (
                <>
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={locked}
                    onClick={() => {
                      const r = approve(alert.id);
                      if (!r.ok) toast.danger('Not executed', r.message);
                    }}
                  >
                    Approve
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => dismiss(alert.id)}>
                    Dismiss
                  </Button>
                  <Link href="/app" className="ml-auto text-[12.5px] text-muted hover:text-ink">
                    Full reasoning on Overview
                  </Link>
                </>
              ) : alert.status === 'executing' ? (
                <span className="flex items-center gap-2 text-[13px] text-ink">
                  <Spinner size={14} className="text-primary" /> Sending order
                </span>
              ) : (
                <span className="text-[13px] text-muted">{alert.status === 'executed' ? alert.result : 'Dismissed.'}</span>
              )}
            </div>
          </>
        ) : check.status === 'within' ? (
          <>
            <p className="mt-1.5 text-[15px] font-medium text-ink">No action suggested</p>
            <p className="mt-1 text-[13px] leading-5 text-muted">Inside every rule at current prices.</p>
          </>
        ) : (
          <>
            <p className="mt-1.5 text-[15px] font-medium text-ink">Watching</p>
            <p className="mt-1 text-[13px] leading-5 text-muted">
              {check.reasons.join(' and ')} {check.reasons.length > 1 ? 'are' : 'is'} close to your limit. The agent will
              suggest a change if a rule is crossed.
            </p>
            <Link href="/app/rules" className={cn(buttonClasses('secondary', 'sm'), 'mt-4')}>
              Review rules
            </Link>
          </>
        )}
      </div>
    </div>
  );
}

const COLS = 10;

export function PositionRow({
  view,
  expanded,
  onToggle,
  expandable,
  allPositions,
  index,
  indicatorId,
}: {
  view: PositionView;
  expanded: boolean;
  onToggle: () => void;
  expandable: boolean;
  allPositions: Position[];
  index: number;
  /** Shared layoutId for the selected-row marker, unique per table */
  indicatorId?: string;
}) {
  const { p, check, alert } = view;
  const lev = leverageOf(p);
  const status: RuleStatus =
    alert?.status === 'pending' ? (alert.severity === 'advisory' ? 'approaching' : 'breached') : check.status;
  return (
    <>
      <motion.tr
        layout="position"
        transition={{ layout: springLayout }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { delay: Math.min(index, 10) * 0.03, duration: 0.3 } }}
        className={cn(
          'group border-t border-line text-[13.5px] transition-colors',
          expandable && 'cursor-pointer hover:bg-bg',
          expanded && 'bg-bg',
        )}
        onClick={expandable ? onToggle : undefined}
      >
        <td className="relative py-3.5 pl-5 pr-3 sm:pl-6">
          {/* One teal marker per table. It travels to whichever row is open (shared layoutId). */}
          {expanded && indicatorId && (
            <motion.span
              layoutId={indicatorId}
              transition={springLayout}
              className="absolute inset-y-0 left-0 w-[3px] bg-primary"
              aria-hidden
            />
          )}
          <ChainBadge chain={p.chain} />
        </td>
        <td className="px-3 py-3.5">
          <span className="whitespace-nowrap font-medium text-ink">{p.symbol}</span>
        </td>
        <td className="px-3 py-3.5">
          <SideTag side={p.side} kind={p.kind} />
        </td>
        <td className="px-3 py-3.5 text-right">
          <div className="tabular-nums text-ink">{fmtUsdCompact(notional(p))}</div>
          <div className="whitespace-nowrap text-[12px] tabular-nums text-faint">
            {fmtSize(p.size, p.asset)} {p.asset}
          </div>
        </td>
        <td className="px-3 py-3.5 text-right tabular-nums">
          {p.kind === 'perp' ? <span className={toneFor(check.leverageUtil)}>{fmtLeverage(lev)}</span> : <span className="text-faint">—</span>}
        </td>
        <td className="px-3 py-3.5 text-right">
          <LiqCell p={p} util={check.liqUtil} />
        </td>
        <td className="px-3 py-3.5 text-right">
          <FundingCell p={p} util={check.fundingUtil} />
        </td>
        <td className="px-3 py-3.5 text-right">
          <PnlText value={pnl(p)} pct={pnlPct(p)} decimals={0} />
        </td>
        <td className={cn('py-3.5 pl-3', expandable ? 'pr-3' : 'pr-5 sm:pr-6')}>
          <RiskIndicator status={status} compact label={alert?.status === 'pending' ? 'Action' : STATUS_LABEL[check.status].replace('Within limit', 'Within')} />
        </td>
        {expandable && (
          <td className="py-3.5 pl-1 pr-4 text-right sm:pr-5">
            <button
              type="button"
              aria-expanded={expanded}
              aria-label={`${expanded ? 'Collapse' : 'Expand'} ${p.symbol} on ${p.chain}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggle();
              }}
              className="rounded-md p-1 text-faint transition-colors group-hover:text-muted"
            >
              <IconChevronDown size={16} className={cn('transition-transform duration-200', expanded && 'rotate-180')} />
            </button>
          </td>
        )}
      </motion.tr>
      {expandable && (
        <tr>
          <td colSpan={COLS} className="p-0">
            <AnimatePresence initial={false}>
              {expanded && (
                <motion.div variants={expand} initial="hidden" animate="show" exit="exit" className="bg-bg">
                  <PositionDetail view={view} allPositions={allPositions} />
                </motion.div>
              )}
            </AnimatePresence>
          </td>
        </tr>
      )}
    </>
  );
}
