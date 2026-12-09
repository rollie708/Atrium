'use client';

import { PageHeader } from '@/components/shared/PageHeader';
import { StatusDot } from '@/components/shared/RiskIndicator';
import { Skeleton } from '@/components/ui/Skeleton';
import type { RuleStatus } from '@/lib/types';
import { useAtriumStore } from '@/store/useAtriumStore';
import { RulesList } from './RulesList';

const ORDER: { status: RuleStatus; label: string }[] = [
  { status: 'breached', label: 'Breached' },
  { status: 'approaching', label: 'Approaching' },
  { status: 'within', label: 'Within limit' },
];

export function RulesView() {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const evaluations = useAtriumStore((s) => s.evaluations);
  const counts = { breached: 0, approaching: 0, within: 0 };
  if (evaluations) for (const e of Object.values(evaluations)) counts[e.status]++;

  return (
    <>
      <PageHeader
        title="Risk rules"
        description="Hard limits the agent enforces. It never proposes an action that would breach one, and it flags any position that does."
        actions={
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg border border-line bg-surface px-4 py-2">
            {ORDER.map((o) => (
              <span key={o.status} className="flex items-center gap-2 whitespace-nowrap text-[13px] text-muted">
                <StatusDot status={o.status} />
                {ready ? <span className="tabular-nums text-ink">{counts[o.status]}</span> : <Skeleton className="h-3 w-3" />}
                {o.label}
              </span>
            ))}
          </div>
        }
      />
      <RulesList />
      <p className="mt-4 max-w-2xl text-[13px] leading-5 text-faint">
        Status updates with every check. Approaching means 80% or more of a limit is in use. Changes are written to the audit
        log with the old and new value.
      </p>
    </>
  );
}
