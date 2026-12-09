import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Skeleton } from '@/components/ui/Skeleton';

interface MetricCardProps {
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  footer?: ReactNode;
  loading?: boolean;
  className?: string;
  /** Teal ground: white figure, near-black supporting text */
  accent?: boolean;
}

/** A single bay in a summary strip. Borders come from the parent grid. */
export function MetricCard({ label, value, sub, footer, loading, className, accent = false }: MetricCardProps) {
  return (
    <div className={cn('flex min-w-0 flex-col px-5 py-6 sm:px-6', accent && 'bg-primary', className)}>
      <p className={cn('text-[13px] font-medium', accent ? 'text-on-primary' : 'text-muted')}>{label}</p>
      {loading ? (
        <>
          <Skeleton className={cn('mt-3 h-8 w-40', accent && 'bg-white/30')} />
          <Skeleton className={cn('mt-2.5 h-4 w-24', accent && 'bg-white/30')} />
        </>
      ) : (
        <>
          <div
            className={cn(
              'mt-2 text-[28px] font-semibold leading-tight tracking-[-0.035em] tabular-nums sm:text-[32px]',
              accent ? 'text-white' : 'text-ink',
            )}
          >
            {value}
          </div>
          {sub && <div className={cn('mt-1.5 text-[13px] tabular-nums', accent ? 'text-on-primary' : 'text-muted')}>{sub}</div>}
          {footer && <div className="mt-auto pt-4">{footer}</div>}
        </>
      )}
    </div>
  );
}
