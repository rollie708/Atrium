'use client';

import { useState, type ReactNode } from 'react';
import { useDisconnect } from 'wagmi';
import { ChainBadge } from '@/components/shared/ChainBadge';
import { KillSwitchPanel } from '@/components/shared/KillSwitch';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconCopy, IconRefresh, Spinner } from '@/components/ui/Icons';
import { Skeleton } from '@/components/ui/Skeleton';
import { Toggle } from '@/components/ui/Toggle';
import { BLEED } from '@/components/ui/Panel';
import { cn } from '@/lib/cn';
import { fmtRelative, shortAddress } from '@/lib/format';
import type { NotificationPrefs } from '@/lib/types';
import { useNow } from '@/hooks/useNow';
import { useAtriumStore } from '@/store/useAtriumStore';
import { toast } from '@/store/useToastStore';

function Section({ id, title, description, children }: { id?: string; title: string; description: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-24 gap-4 border-t border-line py-8 first:border-t-0 first:pt-0 lg:grid-cols-[280px_1fr] lg:gap-12">
      <div>
        <h2 className="text-[16px] font-medium tracking-[-0.015em] text-ink">{title}</h2>
        <p className="mt-1.5 text-[13px] leading-5 text-muted">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const PERMISSIONS: Record<string, { label: string; detail: string }> = {
  hyperliquid: { label: 'Read and trade', detail: 'Scoped API wallet. Cannot withdraw.' },
  solana: { label: 'Read only', detail: 'Balances and token accounts.' },
  ethereum: { label: 'Read only', detail: 'ERC-20 balances.' },
  base: { label: 'Read only', detail: 'ERC-20 balances.' },
};

function Accounts() {
  const now = useNow(1000);
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const address = useAtriumStore((s) => s.address);
  const source = useAtriumStore((s) => s.source);
  const connectors = useAtriumStore((s) => s.connectors);
  const retry = useAtriumStore((s) => s.retryConnector);

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-4 sm:px-5">
        <div className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-full bg-primary-soft">
            <span className="size-3 rounded-full bg-primary" />
          </span>
          <div>
            <p className="font-mono text-[13.5px] text-ink">{shortAddress(address)}</p>
            <p className="text-[12.5px] text-muted">
              {source === 'demo' ? 'Sample address' : 'Primary EVM wallet'}
            </p>
          </div>
        </div>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => {
            if (address) navigator.clipboard?.writeText(address).catch(() => undefined);
            toast.success('Address copied');
          }}
        >
          <IconCopy size={14} />
          Copy address
        </Button>
      </div>
      <ul>
        {!ready
          ? Array.from({ length: 4 }, (_, i) => (
              <li key={i} className="flex items-center gap-4 border-t border-line px-4 py-4 first:border-t-0 sm:px-5">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="ml-auto h-4 w-24" />
              </li>
            ))
          : connectors.map((c) => {
              const perm = PERMISSIONS[c.chain];
              return (
                <li key={c.chain} className="border-t border-line px-4 py-4 first:border-t-0 sm:px-5">
                  <div className="grid grid-cols-1 items-center gap-x-6 gap-y-3 md:grid-cols-[140px_minmax(0,1fr)_auto]">
                    <div>
                      <ChainBadge chain={c.chain} strong />
                      <p className="mt-0.5 pl-4 font-mono text-[12px] text-faint">{shortAddress(c.account)}</p>
                    </div>
                    <div className="order-last md:order-none">
                      <p className="text-[13px] text-ink">
                        {perm.label}
                        {c.chain === 'hyperliquid' && <span className="ml-2 text-[12px] text-primary-strong">Primary connector</span>}
                      </p>
                      <p className="text-[12.5px] text-muted">{perm.detail}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 md:justify-end">
                      {c.state === 'synced' && (
                        <span className="flex items-center gap-2 text-[12.5px] tabular-nums text-muted">
                          <span className="size-1.5 rounded-full bg-success" />
                          Synced {fmtRelative(c.lastSync, now)}
                        </span>
                      )}
                      {c.state === 'syncing' && (
                        <span className="flex items-center gap-2 text-[12.5px] text-muted">
                          <Spinner size={13} className="text-primary" />
                          Syncing
                        </span>
                      )}
                      {c.state === 'delayed' && (
                        <>
                          <span className="flex items-center gap-2 text-[12.5px] tabular-nums text-caution">
                            <span className="size-1.5 rounded-full bg-caution" />
                            Delayed {fmtRelative(c.lastSync, now).replace(' ago', '')}
                          </span>
                          <Button size="sm" onClick={() => retry(c.chain)}>
                            <IconRefresh size={14} />
                            Retry
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  {c.state === 'delayed' && c.note && (
                    <p className="mt-2 rounded-lg bg-caution/[0.07] px-3 py-2 text-[12.5px] leading-5 text-caution/90">{c.note}</p>
                  )}
                </li>
              );
            })}
      </ul>
    </div>
  );
}

const NOTIFY: { key: keyof NotificationPrefs; title: string; description: string }[] = [
  { key: 'critical', title: 'Critical suggestions', description: 'A rule is breached and the agent has a suggested action.' },
  { key: 'approaching', title: 'Warnings and advisories', description: 'Funding, size or liquidation distance is close to a limit.' },
  { key: 'executions', title: 'Execution confirmations', description: 'Fill price, size and fee after every approved action.' },
  { key: 'dailySummary', title: 'Daily summary', description: 'PnL, rule status and decisions at the close of each day.' },
];

const CHANNELS: { key: keyof NotificationPrefs; title: string }[] = [
  { key: 'email', title: 'Email' },
  { key: 'telegram', title: 'Telegram' },
];

function Notifications() {
  const prefs = useAtriumStore((s) => s.notifications);
  const set = useAtriumStore((s) => s.setNotification);
  return (
    <div className="rounded-xl border border-line bg-surface">
      <ul>
        {NOTIFY.map((n) => (
          <li key={n.key} className="flex items-center justify-between gap-6 border-t border-line px-4 py-4 first:border-t-0 sm:px-5">
            <div>
              <p className="text-[14px] text-ink">{n.title}</p>
              <p className="mt-0.5 text-[12.5px] leading-5 text-muted">{n.description}</p>
            </div>
            <Toggle checked={prefs[n.key]} onChange={(v) => set(n.key, v)} label={n.title} />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-line px-4 py-4 sm:px-5">
        <p className="text-[12.5px] text-faint">Also deliver to</p>
        {CHANNELS.map((c) => (
          <label key={c.key} className="flex items-center gap-3 text-[13.5px] text-ink">
            <Toggle checked={prefs[c.key]} onChange={(v) => set(c.key, v)} label={c.title} />
            {c.title}
          </label>
        ))}
        <p className="w-full text-[12px] text-faint">In-app notifications are always on.</p>
      </div>
    </div>
  );
}

function Session() {
  const [open, setOpen] = useState(false);
  const source = useAtriumStore((s) => s.source);
  const storeDisconnect = useAtriumStore((s) => s.disconnect);
  const { disconnect } = useDisconnect();
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="text-[14px] text-ink">Disconnect wallet</p>
        <p className="mt-0.5 text-[12.5px] leading-5 text-muted">
          Ends this session on this device. Rules and notification settings are kept.
        </p>
      </div>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Disconnect
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Disconnect from Atrium?"
        description="The desk closes on this device and the agent stops showing suggestions here. Positions on each venue are unaffected."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Stay connected
            </Button>
            <Button
              variant="primary"
              data-autofocus
              onClick={() => {
                setOpen(false);
                if (source === 'wallet') disconnect();
                storeDisconnect();
                toast.info('Disconnected', 'Connect again any time to reopen your desk.');
              }}
            >
              Disconnect
            </Button>
          </>
        }
      />
    </div>
  );
}

export function SettingsView() {
  return (
    <>
      <PageHeader title="Settings" description="Connected accounts, how you hear from the agent, and the controls that stop it." />
      <div className={cn('rounded-[14px] border border-line bg-surface px-4 py-8 shadow-panel sm:px-8', BLEED)}>
        <Section
          title="Connected accounts"
          description="Each connector reads its chain and reports into one book. Only Hyperliquid has trading permission."
        >
          <Accounts />
        </Section>
        <Section title="Notifications" description="Choose what reaches you outside the app. Everything is in the audit log regardless.">
          <Notifications />
        </Section>
        <Section
          id="kill-switch"
          title="Kill switch"
          description="Stops all agent execution on every connector at once. It does not close positions."
        >
          <KillSwitchPanel />
        </Section>
        <Section title="Session" description="Disconnecting removes access from this device only.">
          <Session />
        </Section>
      </div>
    </>
  );
}
