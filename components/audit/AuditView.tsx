'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/shared/EmptyState';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/Button';
import { IconChevronDown, IconCopy, IconDownload } from '@/components/ui/Icons';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { Skeleton } from '@/components/ui/Skeleton';
import { CHAIN_ORDER, CHAINS } from '@/lib/chains';
import { BLEED } from '@/components/ui/Panel';
import { cn } from '@/lib/cn';
import { dayKey, fmtDayLabel, fmtTime } from '@/lib/format';
import { ease, expand, springLayout } from '@/lib/motion';
import type { AuditEntry, AuditKind, Chain } from '@/lib/types';
import { useAtriumStore } from '@/store/useAtriumStore';
import { toast } from '@/store/useToastStore';
import { ACTOR_LABEL, KIND_LABEL, OutcomeBadge } from './Outcome';

type KindFilter = 'all' | 'suggestion' | 'execution' | 'rule' | 'system';

const KIND_OPTIONS: { value: KindFilter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'suggestion', label: 'Suggestions' },
  { value: 'execution', label: 'Executions' },
  { value: 'rule', label: 'Rule changes' },
  { value: 'system', label: 'System' },
];

function matchesKind(kind: AuditKind, filter: KindFilter) {
  if (filter === 'all') return true;
  if (filter === 'system') return kind === 'system' || kind === 'kill-switch';
  return kind === filter;
}

function toCsv(entries: AuditEntry[]): string {
  const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = ['timestamp', 'kind', 'actor', 'chain', 'title', 'outcome', 'reasoning', 'details', 'reference'];
  const rows = entries.map((e) =>
    [
      new Date(e.timestamp).toISOString(),
      e.kind,
      e.actor,
      e.chain ?? '',
      e.title,
      e.outcome,
      e.reasoning,
      (e.details ?? []).map((d) => `${d.label}: ${d.value}`).join('; '),
      e.ref ?? '',
    ]
      .map((v) => esc(String(v)))
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}

function Entry({ entry, last }: { entry: AuditEntry; last: boolean }) {
  const [open, setOpen] = useState(false);
  const hasMore = Boolean(entry.details?.length) || entry.reasoning.length > 210;
  const node =
    entry.outcome === 'executed'
      ? 'bg-success'
      : entry.outcome === 'engaged' || entry.outcome === 'voided'
        ? 'bg-danger'
        : entry.outcome === 'withheld'
          ? 'bg-caution'
          : entry.outcome === 'raised'
            ? 'bg-primary'
            : 'bg-faint';

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease, layout: springLayout }}
      className="grid grid-cols-[64px_16px_1fr] gap-x-3 sm:grid-cols-[84px_20px_1fr] sm:gap-x-4"
    >
      <time className="pt-[3px] text-right text-[12.5px] tabular-nums text-faint" dateTime={new Date(entry.timestamp).toISOString()}>
        {fmtTime(entry.timestamp)}
      </time>
      <div className="relative flex justify-center" aria-hidden>
        <span className={cn('relative z-10 mt-[7px] size-2 rounded-full ring-4 ring-surface', node)} />
        {!last && <span className="absolute bottom-0 top-[7px] w-px bg-line" />}
      </div>
      <div className="min-w-0 pb-6">
        <p className="text-[14.5px] font-medium leading-6 text-ink">{entry.title}</p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-faint">
          <OutcomeBadge outcome={entry.outcome} />
          <span>{KIND_LABEL[entry.kind]}</span>
          <span>by {ACTOR_LABEL[entry.actor]}</span>
          {entry.chain && (
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-[2px]" style={{ backgroundColor: CHAINS[entry.chain].color }} />
              {CHAINS[entry.chain].name}
            </span>
          )}
          {entry.ref && <span className="font-mono text-[12px]">{entry.ref}</span>}
        </div>
        <p className={cn('mt-2 max-w-3xl text-[13.5px] leading-[1.6] text-muted', !open && 'line-clamp-2')}>{entry.reasoning}</p>
        <AnimatePresence initial={false}>
          {open && entry.details && (
            <motion.div variants={expand} initial="hidden" animate="show" exit="exit">
              <dl className="mt-3 grid max-w-2xl grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-4">
                {entry.details.map((d) => (
                  <div key={d.label} className="bg-surface px-3 py-2">
                    <dt className="text-[12px] text-faint">{d.label}</dt>
                    <dd className="mt-0.5 truncate text-[13px] tabular-nums text-ink">{d.value}</dd>
                  </div>
                ))}
              </dl>
            </motion.div>
          )}
        </AnimatePresence>
        {hasMore && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="tap relative mt-2 inline-flex items-center gap-1 rounded py-1 text-[12.5px] text-muted transition-colors hover:text-ink"
          >
            <IconChevronDown size={13} className={cn('transition-transform', open && 'rotate-180')} />
            {open ? 'Less' : entry.details?.length ? 'Fill details' : 'Full reasoning'}
          </button>
        )}
      </div>
    </motion.li>
  );
}

export function AuditView() {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const log = useAtriumStore((s) => s.auditLog);
  const [kind, setKind] = useState<KindFilter>('all');
  const [chain, setChain] = useState<Chain | 'all'>('all');

  const filtered = useMemo(
    () => log.filter((e) => matchesKind(e.kind, kind) && (chain === 'all' || e.chain === chain)),
    [log, kind, chain],
  );

  const groups = useMemo(() => {
    const map = new Map<number, AuditEntry[]>();
    for (const e of filtered) {
      const k = dayKey(e.timestamp);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(e);
    }
    return [...map.entries()].sort((a, b) => b[0] - a[0]);
  }, [filtered]);

  // Static hosting (NEXT_PUBLIC_STATIC_PREVIEW) runs in a sandboxed frame that blocks downloads, so it copies instead.
  const copyOnly = process.env.NEXT_PUBLIC_STATIC_PREVIEW === 'true';

  const exportCsv = () => {
    const csv = toCsv(filtered);
    if (copyOnly) {
      navigator.clipboard
        .writeText(csv)
        .then(() => toast.success('Audit log copied', `${filtered.length} entries copied as CSV. Paste into any spreadsheet.`))
        .catch(() => toast.danger('Copy blocked', 'This browser did not allow clipboard access.'));
      return;
    }
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atrium-audit-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Audit log exported', `${filtered.length} entries saved as CSV.`);
  };

  return (
    <>
      <PageHeader
        title="Audit log"
        description="Every observation, suggestion, approval and execution, with the reasoning and inputs behind it."
        actions={
          <Button size="sm" onClick={exportCsv} disabled={!ready || !filtered.length}>
            {copyOnly ? <IconCopy size={15} /> : <IconDownload size={15} />}
            {copyOnly ? 'Copy CSV' : 'Export CSV'}
          </Button>
        }
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SegmentedControl label="Filter by type" options={KIND_OPTIONS} value={kind} onChange={setKind} />
        <label className="relative inline-flex items-center self-start sm:self-auto">
          <span className="sr-only">Filter by chain</span>
          <select
            value={chain}
            onChange={(e) => setChain(e.target.value as Chain | 'all')}
            className="h-11 appearance-none rounded-[10px] border border-line bg-surface pl-3 pr-9 text-[16px] text-ink outline-none transition-colors hover:border-line-strong focus-visible:border-primary/60 sm:h-9 sm:text-[13px]"
          >
            <option value="all">All chains</option>
            {CHAIN_ORDER.map((c) => (
              <option key={c} value={c}>
                {CHAINS[c].name}
              </option>
            ))}
          </select>
          <IconChevronDown size={14} className="pointer-events-none absolute right-3 text-faint" />
        </label>
      </div>

      <section className={cn('rounded-[14px] border border-line bg-surface', BLEED)}>
        {!ready ? (
          <div className="space-y-6 p-6">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex gap-4">
                <Skeleton className="h-4 w-16" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : groups.length === 0 ? (
          <EmptyState
            title="Nothing matches these filters"
            description="Try another type or chain. Every agent decision is recorded here as it happens."
            action={
              <Button
                size="sm"
                onClick={() => {
                  setKind('all');
                  setChain('all');
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          groups.map(([day, entries], gi) => (
            <div key={day}>
              <div
                className={cn(
                  'sticky top-16 z-10 flex items-baseline justify-between border-b border-line bg-surface/95 px-5 py-3 backdrop-blur max-sm:top-[121px] sm:px-6',
                  gi === 0 ? 'rounded-t-[14px]' : 'border-t',
                )}
              >
                <h2 className="text-[13px] font-medium text-ink">{fmtDayLabel(day)}</h2>
                <span className="text-[12px] tabular-nums text-faint">
                  {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
                </span>
              </div>
              <ol className="px-3 pt-5 sm:px-6">
                {entries.map((e, i) => (
                  <Entry key={e.id} entry={e} last={i === entries.length - 1} />
                ))}
              </ol>
            </div>
          ))
        )}
      </section>
    </>
  );
}
