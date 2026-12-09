import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface EmptyStateProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

/** Quiet arch outline as the empty-state mark, so emptiness reads as calm rather than broken. */
export function EmptyState({ title, description, action, icon, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      {icon ?? (
        <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden className="text-line-strong">
          <path d="M9 38V21a13 13 0 0 1 26 0v17" stroke="currentColor" strokeWidth="1.5" />
          <path d="M4 38h36" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      )}
      <p className="mt-4 text-[15px] font-medium text-ink">{title}</p>
      {description && <div className="mt-1.5 max-w-sm text-[13px] leading-5 text-muted">{description}</div>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
