'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useState } from 'react';
import { Meter, RiskIndicator } from '@/components/shared/RiskIndicator';
import { Button } from '@/components/ui/Button';
import { IconPencil } from '@/components/ui/Icons';
import { Skeleton } from '@/components/ui/Skeleton';
import { CHAINS } from '@/lib/chains';
import { BLEED } from '@/components/ui/Panel';
import { cn } from '@/lib/cn';
import { fadeRise, springLayout, staggerContainer } from '@/lib/motion';
import { ruleDisplay } from '@/lib/risk';
import type { Chain, RiskRule, RuleEvaluation } from '@/lib/types';
import { useAtriumStore } from '@/store/useAtriumStore';
import { toast } from '@/store/useToastStore';
import { RuleEditor } from './RuleEditor';

function subjectName(e?: RuleEvaluation) {
  if (!e) return '';
  if (e.ruleId === 'chain-concentration') return CHAINS[e.subject as Chain]?.name ?? e.subject;
  return e.subject;
}

function currentDisplay(rule: RiskRule, e?: RuleEvaluation) {
  if (!e) return '—';
  const decimals = rule.unit === '%/h' ? 4 : rule.unit === 'x' ? 2 : rule.id === 'max-daily-loss' ? 2 : 1;
  return ruleDisplay(e.current, rule.unit, decimals);
}

const MEASURED_ON: Record<string, string> = {
  'max-leverage': 'the most leveraged perp',
  'max-daily-loss': 'the whole portfolio',
  'max-position-size': 'the largest position',
  'funding-threshold': 'the perp paying the most funding',
  'liq-distance': 'the perp closest to liquidation',
  'chain-concentration': 'the chain with the most exposure',
};

export function RulesList() {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const rules = useAtriumStore((s) => s.rules);
  const evaluations = useAtriumStore((s) => s.evaluations);
  const updateRule = useAtriumStore((s) => s.updateRule);
  const [editing, setEditing] = useState<string | null>(null);

  return (
    <motion.ul
      variants={staggerContainer(0.06, 0.05)}
      initial="hidden"
      animate="show"
      className={cn('overflow-hidden rounded-[14px] border border-line bg-surface', BLEED)}
    >
      {rules.map((rule, i) => {
        const e = evaluations?.[rule.id];
        const open = editing === rule.id;
        const subject = subjectName(e);
        return (
          <motion.li
            key={rule.id}
            variants={fadeRise}
            layout="position"
            transition={{ layout: springLayout }}
            className={cn(i > 0 && 'border-t border-line')}
          >
            <div className="grid gap-4 px-5 py-5 sm:px-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_132px_auto] lg:items-center lg:gap-8">
              <div className="min-w-0">
                <p className="text-[15px] font-medium text-ink">{rule.name}</p>
                <p className="mt-1 max-w-md text-[13px] leading-5 text-muted">{rule.description}</p>
              </div>

              <div className="min-w-0">
                {!ready || !e ? (
                  <>
                    <Skeleton className="h-4 w-40" />
                    <Skeleton className="mt-3 h-1.5 w-full" />
                  </>
                ) : (
                  <>
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="min-w-0 truncate">
                        <span className="font-medium tabular-nums text-ink">{currentDisplay(rule, e)}</span>
                        <span className="text-faint"> on {subject}</span>
                      </span>
                      <span className="shrink-0 tabular-nums text-muted">
                        {rule.direction === 'max' ? 'Limit' : 'Min.'} {ruleDisplay(rule.value, rule.unit, rule.decimals)}
                      </span>
                    </div>
                    <Meter className="mt-2.5" utilization={e.utilization} status={e.status} />
                  </>
                )}
              </div>

              <div className="flex items-center justify-between gap-3 lg:block">
                {ready && e ? <RiskIndicator status={e.status} /> : <Skeleton className="h-6 w-24" />}
                <div className="lg:hidden">
                  <Button
                    variant={open ? 'ghost' : 'secondary'}
                    size="sm"
                    onClick={() => setEditing(open ? null : rule.id)}
                    aria-expanded={open}
                  >
                    {open ? 'Close' : 'Edit'}
                  </Button>
                </div>
              </div>

              <div className="hidden lg:block">
                <Button
                  variant={open ? 'ghost' : 'secondary'}
                  size="sm"
                  onClick={() => setEditing(open ? null : rule.id)}
                  aria-expanded={open}
                >
                  {!open && <IconPencil size={14} />}
                  {open ? 'Close' : 'Edit'}
                </Button>
              </div>
            </div>
            <AnimatePresence initial={false}>
              {open && (
                <RuleEditor
                  key={rule.id}
                  rule={rule}
                  evaluation={e}
                  subjectLabel={MEASURED_ON[rule.id]}
                  onCancel={() => setEditing(null)}
                  onSave={(v) => {
                    updateRule(rule.id, v);
                    setEditing(null);
                    toast.success('Rule saved', `${rule.name} is now ${ruleDisplay(v, rule.unit, rule.decimals)}.`);
                  }}
                />
              )}
            </AnimatePresence>
          </motion.li>
        );
      })}
    </motion.ul>
  );
}
