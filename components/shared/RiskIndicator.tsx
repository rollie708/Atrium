import { cn } from '@/lib/cn';
import type { RuleStatus } from '@/lib/types';
import { Badge, TONE_BG, type Tone } from '@/components/ui/Badge';

export const STATUS_TONE: Record<RuleStatus, Tone> = {
  within: 'success',
  approaching: 'caution',
  breached: 'danger',
};

export const STATUS_LABEL: Record<RuleStatus, string> = {
  within: 'Within limit',
  approaching: 'Approaching',
  breached: 'Breached',
};

/** Shape carries status as well as colour: teal dot, hollow ring, solid black square. */
export function StatusDot({ status, className, inverse = false }: { status: RuleStatus; className?: string; inverse?: boolean }) {
  const ink = inverse ? 'text-on-ink' : 'text-ink';
  if (status === 'within') return <span className={cn('size-2 shrink-0 rounded-full bg-primary', className)} aria-hidden />;
  if (status === 'approaching')
    return <span className={cn('size-2 shrink-0 rounded-full border-[1.5px] border-current', ink, className)} aria-hidden />;
  return (
    <span className={cn('relative inline-flex size-2 shrink-0', ink, className)} aria-hidden>
      <span className="absolute inset-0 animate-live rounded-[1px] bg-current" />
      <span className="relative size-2 rounded-[1px] bg-current" />
    </span>
  );
}

export function RiskIndicator({
  status,
  label,
  compact = false,
}: {
  status: RuleStatus;
  label?: string;
  compact?: boolean;
}) {
  if (compact) {
    return (
      <span className="inline-flex items-center gap-2 text-[13px] text-muted">
        <StatusDot status={status} />
        {label ?? STATUS_LABEL[status]}
      </span>
    );
  }
  return (
    <Badge tone={STATUS_TONE[status]}>
      <StatusDot status={status} inverse={status === 'breached'} />
      {label ?? STATUS_LABEL[status]}
    </Badge>
  );
}

/**
 * Utilization bar. The track spans 0–125% of the limit; the tick marks the limit itself,
 * so a breach visibly crosses it.
 */
export function Meter({
  utilization,
  status,
  className,
}: {
  utilization: number;
  status: RuleStatus;
  className?: string;
}) {
  const fill = Math.min(1, Math.max(0, utilization / 1.25)) * 100;
  return (
    <div className={cn('relative h-1.5 w-full rounded-full bg-elevated', className)}>
      {/* A full-width bar slid left inside a clipped track: the fill moves by transform and keeps its rounded end. */}
      <div className="h-full overflow-hidden rounded-full">
        <div
          className={cn(
            'h-full w-full rounded-full transition-[transform,background-color] duration-700 [transition-timing-function:var(--ease-out-quint)]',
            TONE_BG[STATUS_TONE[status]],
          )}
          style={{ transform: `translateX(${fill - 100}%)` }}
        />
      </div>
      <span className="absolute -top-1 bottom-[-4px] left-[80%] w-px bg-line-strong" aria-hidden />
    </div>
  );
}
