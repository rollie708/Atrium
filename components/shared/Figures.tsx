import { cn } from '@/lib/cn';
import { fmtSignedPct, fmtSignedUsd } from '@/lib/format';
import type { Side } from '@/lib/types';

export function PnlText({
  value,
  pct,
  decimals = 2,
  className,
  plain = false,
}: {
  value: number;
  pct?: number;
  decimals?: number;
  className?: string;
  /** Near-black regardless of sign, for teal grounds */
  plain?: boolean;
}) {
  const tone = plain ? 'text-on-primary' : value > 0.005 ? 'text-success' : value < -0.005 ? 'text-danger' : 'text-muted';
  return (
    <span className={cn('tabular-nums', tone, className)}>
      {fmtSignedUsd(value, decimals)}
      {pct != null && <span className="ml-1.5 text-[12px] opacity-80">{fmtSignedPct(pct, 1)}</span>}
    </span>
  );
}

export function SideTag({ side, kind }: { side: Side; kind: 'perp' | 'spot' }) {
  if (kind === 'spot') {
    return <span className="text-[13px] text-muted">Spot</span>;
  }
  return (
    <span className={cn('text-[13px] font-medium', side === 'long' ? 'text-success' : 'text-danger')}>
      {side === 'long' ? 'Long' : 'Short'}
    </span>
  );
}
