'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useId } from 'react';
import { Logo } from '@/components/ui/Logo';
import { XIconLink } from '@/components/ui/XLink';
import { cn } from '@/lib/cn';
import { fmtRelative } from '@/lib/format';
import { springLayout } from '@/lib/motion';
import { useNow } from '@/hooks/useNow';
import { useAtriumStore } from '@/store/useAtriumStore';
import { isActive, NAV_ITEMS } from './nav';

function AgentStatus() {
  const now = useNow(1000);
  const locked = useAtriumStore((s) => s.isKillSwitchActive);
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const lastTick = useAtriumStore((s) => s.lastTickAt);
  const positions = useAtriumStore((s) => s.positions.length);
  const rules = useAtriumStore((s) => s.rules.length);
  const connectors = useAtriumStore((s) => s.connectors);
  const synced = connectors.filter((c) => c.state === 'synced').length;

  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-center gap-2.5">
        <span className="relative flex size-2">
          {ready && !locked && <span className="absolute inset-0 animate-live rounded-full bg-primary" />}
          <span className={cn('relative size-2', locked ? 'rounded-[1px] bg-ink' : ready ? 'rounded-full bg-primary' : 'rounded-full bg-line-strong')} />
        </span>
        <p className="text-[13px] font-semibold text-ink">
          {locked ? 'Agent halted' : ready ? 'Agent monitoring' : 'Agent starting'}
        </p>
      </div>
      <dl className="mt-3 space-y-1.5 text-[12px] leading-4 text-faint">
        <div className="flex justify-between gap-2">
          <dt>Last check</dt>
          <dd className="tabular-nums text-muted">{ready ? fmtRelative(lastTick, now) : '—'}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>Coverage</dt>
          <dd className="tabular-nums text-muted">
            {positions} positions, {rules} rules
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt>Connectors</dt>
          <dd className={cn('tabular-nums', synced < connectors.length ? 'font-medium text-primary-strong' : 'text-muted')}>
            {ready ? `${synced} of ${connectors.length} synced` : '—'}
          </dd>
        </div>
      </dl>
    </div>
  );
}

export function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname() ?? '/app';
  const instance = useId();
  const allAlerts = useAtriumStore((s) => s.alerts);
  const alerts = allAlerts.filter((a) => a.status === 'pending');
  const evaluations = useAtriumStore((s) => s.evaluations);
  const breached = evaluations ? Object.values(evaluations).filter((e) => e.status === 'breached').length : 0;
  const counts: Record<string, { n: number; tone: string } | undefined> = {
    '/app': alerts.length
      ? { n: alerts.length, tone: '' }
      : undefined,
    '/app/rules': breached ? { n: breached, tone: '' } : undefined,
  };

  return (
    <div className="flex h-full flex-col px-4 pb-4 pt-5">
      <Link href="/" className="mb-7 inline-flex min-h-11 w-fit items-center rounded-md px-2" onClick={onNavigate}>
        <Logo inverse />
      </Link>
      <nav aria-label="Primary" className="flex flex-col gap-0.5">
        {NAV_ITEMS.map((item) => {
          const active = isActive(pathname, item.href);
          const count = counts[item.href];
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'relative flex h-11 items-center gap-3 rounded-[10px] px-3 text-[14px] font-medium transition-colors duration-200',
                active ? 'text-on-primary' : 'text-muted hover:bg-elevated hover:text-ink',
              )}
            >
              {active && (
                <motion.span
                  layoutId={`nav-active-${instance}`}
                  className="absolute inset-0 rounded-[10px] bg-primary"
                  transition={springLayout}
                />
              )}
              <Icon size={17} className="relative" />
              <span className="relative flex-1">{item.label}</span>
              {count && (
                <span
                  className={cn(
                    'relative rounded-md px-1.5 py-0.5 text-[12px] font-semibold tabular-nums',
                    active ? 'bg-on-primary text-primary-strong' : 'bg-ink text-on-ink',
                  )}
                >
                  {count.n}
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      <div className="mt-auto space-y-3 pt-6">
        <AgentStatus />
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/architecture"
            onClick={onNavigate}
            className="block rounded-md px-2 py-3 text-[13px] text-faint transition-colors hover:text-ink lg:py-1 lg:text-[12px]"
          >
            How Atrium is built
          </Link>
          <XIconLink size="sm" placement="above" className="mr-1" />
        </div>
      </div>
    </div>
  );
}

export function Sidebar({ className }: { className?: string }) {
  return (
    <aside className={cn('flex-col border-r border-line bg-bg', className)}>
      <SidebarContent />
    </aside>
  );
}
