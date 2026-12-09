'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { OutcomeBadge } from '@/components/audit/Outcome';
import { Panel } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { CHAINS } from '@/lib/chains';
import { fmtShortTime, fmtDayLabel } from '@/lib/format';
import { ease } from '@/lib/motion';
import { useAtriumStore } from '@/store/useAtriumStore';

export function AuditPreview({ className }: { className?: string }) {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const log = useAtriumStore((s) => s.auditLog);
  const entries = log.slice(0, 5);

  return (
    <Panel
      className={className}
      title="Recent decisions"
      description="Every suggestion, approval and rule change, in order."
      actions={
        <Link href="/app/audit" className="tap relative rounded-md px-2 py-1 text-[13px] text-muted transition-colors hover:text-ink">
          Open audit log
        </Link>
      }
    >
      {!ready ? (
        <div className="space-y-4 px-5 pb-5 sm:px-6">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-4 flex-1" />
            </div>
          ))}
        </div>
      ) : (
        <ol className="pb-2">
          <AnimatePresence initial={false}>
            {entries.map((e) => (
              <motion.li
                key={e.id}
                layout="position"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease }}
                className="grid grid-cols-[52px_1fr] gap-3 border-t border-line px-5 py-3 sm:px-6"
              >
                <div className="pt-0.5 text-[12px] tabular-nums leading-5 text-faint">
                  {fmtDayLabel(e.timestamp) === 'Today' ? fmtShortTime(e.timestamp) : fmtDayLabel(e.timestamp).replace('Yesterday', 'Yest.')}
                </div>
                <div className="min-w-0">
                  <p className="line-clamp-2 text-[13.5px] leading-5 text-ink">{e.title}</p>
                  <div className="mt-1.5 flex items-center gap-2.5">
                    <OutcomeBadge outcome={e.outcome} />
                    {e.chain && (
                      <span className="flex items-center gap-1.5 text-[12px] text-faint">
                        <span className="size-1.5 rounded-[2px]" style={{ backgroundColor: CHAINS[e.chain].color }} />
                        {CHAINS[e.chain].name}
                      </span>
                    )}
                  </div>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
      )}
    </Panel>
  );
}
