'use client';

import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import Link from 'next/link';
import { EmptyState } from '@/components/shared/EmptyState';
import { Badge } from '@/components/ui/Badge';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { IconLock } from '@/components/ui/Icons';
import { Panel } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { cn } from '@/lib/cn';
import { fmtRelative } from '@/lib/format';
import { alertExit, alertItem, springLayout, staggerContainer } from '@/lib/motion';
import { useNow } from '@/hooks/useNow';
import { useAtriumStore } from '@/store/useAtriumStore';
import { AlertCard } from './AlertCard';

function AlertSkeleton() {
  return (
    <div className="rounded-xl border border-line p-5">
      <div className="flex gap-3">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-6 w-24" />
      </div>
      <Skeleton className="mt-4 h-5 w-56" />
      <Skeleton className="mt-2 h-4 w-full max-w-md" />
      <Skeleton className="mt-4 h-16 w-full" />
    </div>
  );
}

export function RiskAlerts({ className, bodyClassName }: { className?: string; bodyClassName?: string }) {
  const now = useNow(1000);
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const alerts = useAtriumStore((s) => s.alerts);
  const locked = useAtriumStore((s) => s.isKillSwitchActive);
  const positions = useAtriumStore((s) => s.positions.length);
  const rules = useAtriumStore((s) => s.rules.length);
  const lastTick = useAtriumStore((s) => s.lastTickAt);
  const pending = alerts.filter((a) => a.status === 'pending').length;

  return (
    <Panel
      className={className}
      title="Agent suggestions"
      description="Reasoning and impact for each. Nothing executes until you approve it."
      actions={
        ready && pending > 0 ? (
          <Badge tone={alerts.some((a) => a.severity === 'critical' && a.status === 'pending') ? 'danger' : 'caution'}>
            <span className="tabular-nums">{pending}</span> pending
          </Badge>
        ) : undefined
      }
      bodyClassName={cn('px-3 pb-3 sm:px-4 sm:pb-4', bodyClassName)}
    >
      {!ready ? (
        <div className="space-y-3">
          <AlertSkeleton />
          <AlertSkeleton />
        </div>
      ) : alerts.length === 0 ? (
        locked ? (
          <EmptyState
            icon={
              <span className="flex size-11 items-center justify-center rounded-full bg-ink text-on-ink">
                <IconLock size={18} />
              </span>
            }
            title="Suggestions are paused"
            description="The kill switch is engaged. The agent keeps monitoring and logging, but will not raise or execute anything until you release it."
            action={
              <Link href="/app/settings#kill-switch" className={buttonClasses('secondary', 'sm')}>
                Manage kill switch
              </Link>
            }
          />
        ) : (
          <EmptyState
            title="No suggestions pending"
            description={`All ${positions} positions are inside your ${rules} rules as of the last check, ${fmtRelative(lastTick, now)}.`}
          />
        )
      ) : (
        // Cards stagger in on first show. A resolved card leaves to the right and is popped out of
        // the flow at once, so the cards below glide up by layout animation while it fades.
        <LayoutGroup>
          <motion.ul
            className="relative flex flex-col gap-3"
            variants={staggerContainer(0.08, 0.1)}
            initial="hidden"
            animate="show"
          >
            <AnimatePresence mode="popLayout">
              {alerts.map((a, i) => (
                <motion.li
                  key={a.id}
                  layoutId={`alert-${a.id}`}
                  layout="position"
                  variants={alertItem}
                  exit={alertExit}
                  transition={{ layout: springLayout }}
                >
                  <AlertCard alert={a} defaultOpen={i === 0} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </LayoutGroup>
      )}
    </Panel>
  );
}
