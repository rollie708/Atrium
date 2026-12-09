'use client';

import { ChainBadge } from '@/components/shared/ChainBadge';
import { KillSwitchPanel } from '@/components/shared/KillSwitch';
import { Panel } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import { fmtRelative } from '@/lib/format';
import { useNow } from '@/hooks/useNow';
import { useAtriumStore } from '@/store/useAtriumStore';

const ACCESS: Record<string, string> = {
  hyperliquid: 'Trades',
  solana: 'Reads',
  ethereum: 'Reads',
  base: 'Reads',
};

/** What the agent can reach right now, and the switch that stops all of it. */
export function ExecutionPanel({ className }: { className?: string }) {
  const now = useNow(1000);
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const connectors = useAtriumStore((s) => s.connectors);
  const locked = useAtriumStore((s) => s.isKillSwitchActive);

  return (
    <Panel
      className={className}
      title="Execution"
      description={locked ? 'Locked. The agent watches but cannot act.' : 'Orders go out only after you approve them.'}
    >
      <ul className="border-t border-line">
        {!ready
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="flex items-center justify-between border-b border-line px-4 py-3 sm:px-6">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-20" />
              </li>
            ))
          : connectors.map((c) => {
              const synced = c.state === 'synced';
              return (
                <li key={c.chain} className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-6">
                  <span className="flex min-w-0 items-center gap-3">
                    <ChainBadge chain={c.chain} strong />
                    <span
                      className={cn(
                        'rounded-[5px] px-1.5 py-0.5 text-[12px] font-medium',
                        ACCESS[c.chain] === 'Trades' && !locked ? 'bg-primary-soft text-primary-strong' : 'bg-elevated text-muted',
                      )}
                    >
                      {ACCESS[c.chain] === 'Trades' && locked ? 'Locked' : ACCESS[c.chain]}
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-2 text-[12.5px] tabular-nums text-muted">
                    <span
                      className={cn('size-1.5', synced ? 'rounded-full bg-primary' : 'rounded-full border border-ink')}
                      aria-hidden
                    />
                    {synced ? fmtRelative(c.lastSync, now) : c.state === 'syncing' ? 'Syncing' : 'Delayed'}
                  </span>
                </li>
              );
            })}
      </ul>
      <div className="p-4 sm:p-5">
        <KillSwitchPanel />
      </div>
    </Panel>
  );
}
