import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Page-level surfaces run edge to edge on phones. Cards nested inside them then get the full width
 * instead of sitting in a frame within a frame; from `sm` up they are rounded panels again.
 */
export const BLEED = '-mx-4 rounded-none border-x-0 sm:mx-0 sm:rounded-[14px] sm:border-x';

interface PanelProps {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  id?: string;
}

export function Panel({ title, description, actions, children, className, bodyClassName, id }: PanelProps) {
  return (
    <section id={id} className={cn('rounded-[14px] border border-line bg-surface shadow-panel', BLEED, className)}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-4 px-4 pb-4 pt-5 sm:px-6">
          <div className="min-w-0 flex-1">
            {title && <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-ink">{title}</h2>}
            {description && <p className="mt-1 text-[13px] leading-5 text-muted">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}
