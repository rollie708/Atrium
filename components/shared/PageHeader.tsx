'use client';

import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { fmtRelative } from '@/lib/format';
import { useNow } from '@/hooks/useNow';
import { useAtriumStore } from '@/store/useAtriumStore';

/** Live status for the book: pulses while the agent is checking, squares off when locked. */
function LiveStatus() {
  const now = useNow(1000);
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const locked = useAtriumStore((s) => s.isKillSwitchActive);
  const last = useAtriumStore((s) => s.lastTickAt);
  return (
    <span className="inline-flex h-9 items-center gap-2.5 rounded-full border border-line bg-surface px-3.5 text-[13px] text-muted">
      <span className="relative flex size-2" aria-hidden>
        {ready && !locked && <span className="absolute inset-0 animate-live rounded-full bg-primary" />}
        <span className={cn('relative size-2', locked ? 'rounded-[1px] bg-ink' : ready ? 'rounded-full bg-primary' : 'rounded-full bg-line-strong')} />
      </span>
      <span className="font-medium text-ink">{locked ? 'Locked' : ready ? 'Live' : 'Loading'}</span>
      {ready && <span className="tabular-nums">updated {fmtRelative(last, now)}</span>}
    </span>
  );
}

/** Page title row for the app: compact, with room for actions or the live status on the right. */
export function PageHeader({
  title,
  description,
  actions,
  live = false,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  live?: boolean;
}) {
  return (
    <div className="mb-5 flex flex-col gap-4 sm:mb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="display text-[30px] text-ink sm:text-[38px]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[14px] leading-6 text-muted">{description}</p>}
      </div>
      {(actions || live) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {live && <LiveStatus />}
          {actions}
        </div>
      )}
    </div>
  );
}
