'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useRef, useState } from 'react';
import { ChainBadge } from '@/components/shared/ChainBadge';
import { Badge, type Tone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { IconCheck, IconChevronDown, IconChevronRight, Spinner } from '@/components/ui/Icons';
import { projectAction, type ImpactRow } from '@/lib/agent';
import { cn } from '@/lib/cn';
import { fmtRelative } from '@/lib/format';
import { ease, expand, springHover, springLayout } from '@/lib/motion';
import type { Alert, AlertStatus, Chain, DetailRow, Severity } from '@/lib/types';
import { useNow } from '@/hooks/useNow';
import { useAtriumStore } from '@/store/useAtriumStore';
import { toast } from '@/store/useToastStore';

const SEVERITY: Record<Severity, { label: string; tone: Tone }> = {
  critical: { label: 'Critical', tone: 'danger' },
  warning: { label: 'Warning', tone: 'caution' },
  advisory: { label: 'Advisory', tone: 'neutral' },
};

export interface AlertCardViewProps {
  severity: Severity;
  chain: Chain;
  title: string;
  summary: string;
  reasoning: string[];
  inputs: DetailRow[];
  actionDetail: string;
  ruleName?: string;
  createdLabel: string;
  impact: ImpactRow[];
  status: AlertStatus;
  result?: string;
  venue: string;
  locked?: boolean;
  defaultOpen?: boolean;
  onApprove: () => void;
  onDismiss: () => void;
}

/**
 * Approve morphs through the order's life: the label gives way to a spinner while the order is
 * sent, then a check springs in and the button turns black. Each phase swaps with AnimatePresence.
 */
function ApproveButton({ status, locked, onApprove }: { status: AlertStatus; locked?: boolean; onApprove: () => void }) {
  const phase = status === 'executing' ? 'sending' : status === 'executed' ? 'done' : 'idle';
  return (
    <Button
      variant={phase === 'done' ? 'dark' : 'primary'}
      size="sm"
      onClick={onApprove}
      disabled={status !== 'pending' || locked}
      aria-live="polite"
      className={cn('min-w-[112px]', phase !== 'idle' && 'disabled:opacity-100')}
    >
      {/* The label clips inside its own box, so the button can keep its enlarged touch area. */}
      <span className="flex overflow-hidden py-0.5">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={phase}
          className="flex items-center gap-1.5"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.2, ease }}
        >
          {phase === 'idle' && 'Approve'}
          {phase === 'sending' && (
            <>
              <Spinner size={14} />
              <span className="sr-only">Sending</span>
            </>
          )}
          {phase === 'done' && (
            <>
              <motion.span
                className="flex"
                initial={{ scale: 0, rotate: -90 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={springHover}
              >
                <IconCheck size={14} strokeWidth={2.5} />
              </motion.span>
              Approved
            </>
          )}
        </motion.span>
      </AnimatePresence>
      </span>
    </Button>
  );
}

/** Presentational card. Used by the live dashboard and by the example on the home page. */
export function AlertCardView(props: AlertCardViewProps) {
  const {
    severity,
    chain,
    title,
    summary,
    reasoning,
    inputs,
    actionDetail,
    ruleName,
    createdLabel,
    impact,
    status,
    result,
    venue,
    locked,
    defaultOpen = false,
    onApprove,
    onDismiss,
  } = props;
  const [open, setOpen] = useState(defaultOpen);
  const sev = SEVERITY[severity];
  const busy = status !== 'pending';

  return (
    <article
      className={cn(
        // Lays out by its own width (container queries), so it reads the same in a side column or full width.
        '@container overflow-hidden rounded-xl border bg-surface transition-colors duration-300',
        status === 'executed' ? 'border-success/40' : status === 'dismissed' ? 'border-line opacity-70' : 'border-line',
      )}
    >
      <div className="p-4 @md:p-5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Badge tone={sev.tone}>
            <span
              className={cn(
                'size-1.5',
                severity === 'critical' ? 'rounded-[1px] bg-on-ink' : severity === 'warning' ? 'rounded-full border border-ink' : 'rounded-full bg-faint',
              )}
            />
            {sev.label}
          </Badge>
          <ChainBadge chain={chain} />
          <span className="text-[13px] tabular-nums text-faint">{createdLabel}</span>
          {ruleName && <span className="ml-auto hidden text-[12px] text-faint @md:inline">{ruleName}</span>}
        </div>

        <h3 className="mt-3 text-[18px] font-semibold leading-snug tracking-[-0.02em] text-ink">{title}</h3>
        <p className="mt-1 text-sm leading-6 text-muted">{summary}</p>

        {impact.length > 0 && (
          <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-2 rounded-lg bg-bg px-4 py-3 @md:grid-cols-2">
            {impact.map((row) => (
              <div key={row.label} className="flex items-center justify-between gap-3 text-[13px]">
                <dt className="text-muted">{row.label}</dt>
                <dd className="flex items-center gap-1.5 tabular-nums">
                  <span className="text-faint">{row.from}</span>
                  <IconChevronRight size={12} className="text-faint" />
                  <span className="font-medium text-ink">{row.to}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="tap relative mt-3 inline-flex items-center gap-1.5 rounded-md py-1 text-[13px] text-muted transition-colors hover:text-ink"
        >
          <IconChevronDown
            size={14}
            className={cn('transition-transform duration-200', open && 'rotate-180')}
          />
          {open ? 'Hide reasoning' : 'Show reasoning'}
        </button>
        <AnimatePresence initial={false}>
          {open && (
            <motion.div variants={expand} initial="hidden" animate="show" exit="exit">
              <div className="pt-3">
                <ul className="space-y-2">
                  {reasoning.map((r) => (
                    <li key={r} className="flex gap-3 text-[13.5px] leading-[1.6] text-ink/85">
                      <span className="mt-[9px] h-px w-2.5 shrink-0 bg-primary/70" aria-hidden />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
                <dl className="mt-4 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line @md:grid-cols-3">
                  {inputs.map((i) => (
                    <div key={i.label} className="bg-surface px-3 py-2">
                      <dt className="text-[12px] text-faint">{i.label}</dt>
                      <dd className="mt-0.5 text-[13px] tabular-nums text-ink">{i.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* The footer glides with the card's reasoning instead of jumping when it opens or closes. */}
      <motion.div
        layout="position"
        transition={{ layout: springLayout }}
        className={cn(
          'flex min-h-[60px] flex-col gap-3 border-t px-4 py-3 transition-colors duration-300 @md:flex-row @md:items-center @md:justify-between @md:px-5',
          status === 'executed' ? 'border-success/25 bg-success/[0.05]' : 'border-line',
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={status}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18 }}
            className="flex min-w-0 items-center gap-2 text-[13px] leading-5"
          >
            {status === 'pending' && <span className="text-muted">{locked ? 'Execution is locked by the kill switch.' : actionDetail}</span>}
            {status === 'executing' && (
              <span className="flex items-center gap-2 text-ink">
                <Spinner size={14} className="text-primary-strong" />
                Sending order to {venue}
              </span>
            )}
            {status === 'executed' && (
              <span className="flex items-center gap-2 text-ink">
                <motion.span
                  className="flex size-4 items-center justify-center rounded-full bg-success text-on-ink"
                  initial={{ scale: 0, rotate: -90 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ ...springHover, delay: 0.1 }}
                >
                  <IconCheck size={11} strokeWidth={2.25} />
                </motion.span>
                {result ?? 'Executed.'}
              </span>
            )}
            {status === 'dismissed' && <span className="text-muted">Dismissed. Logged to the audit log.</span>}
          </motion.p>
        </AnimatePresence>
        <div className="flex shrink-0 items-center gap-2">
          <Button variant="ghost" size="sm" onClick={onDismiss} disabled={busy}>
            Dismiss
          </Button>
          <ApproveButton status={status} locked={locked} onApprove={onApprove} />
        </div>
      </motion.div>
    </article>
  );
}

/** Store-connected card. Impact is projected against the live book until a decision is made. */
export function AlertCard({ alert, defaultOpen }: { alert: Alert; defaultOpen?: boolean }) {
  const now = useNow(5000);
  const positions = useAtriumStore((s) => s.positions);
  const balances = useAtriumStore((s) => s.balances);
  const rules = useAtriumStore((s) => s.rules);
  const locked = useAtriumStore((s) => s.isKillSwitchActive);
  const approve = useAtriumStore((s) => s.approveAlert);
  const dismiss = useAtriumStore((s) => s.dismissAlert);
  const frozen = useRef<ImpactRow[] | null>(null);

  const liveImpact = useMemo(
    () => (alert.status === 'pending' ? projectAction(positions, balances, alert) : null),
    [positions, balances, alert],
  );
  if (liveImpact) frozen.current = liveImpact;
  const impact = liveImpact ?? frozen.current ?? [];
  const venue = positions.find((p) => p.id === alert.positionId)?.venue ?? 'venue';
  const target = alert.action.type === 'hedge' ? 'Hyperliquid' : venue;

  return (
    <AlertCardView
      severity={alert.severity}
      chain={alert.chain}
      title={alert.title}
      summary={alert.summary}
      reasoning={alert.reasoning}
      inputs={alert.inputs}
      actionDetail={alert.action.detail}
      ruleName={rules.find((r) => r.id === alert.ruleId)?.name}
      createdLabel={fmtRelative(alert.createdAt, now)}
      impact={impact}
      status={alert.status}
      result={alert.result}
      venue={target}
      locked={locked}
      defaultOpen={defaultOpen}
      onApprove={() => {
        const r = approve(alert.id);
        if (!r.ok) toast.danger('Not executed', r.message);
      }}
      onDismiss={() => dismiss(alert.id)}
    />
  );
}
