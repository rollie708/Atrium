import { Badge, type Tone } from '@/components/ui/Badge';
import type { AuditKind, AuditOutcome } from '@/lib/types';

const OUTCOMES: Record<AuditOutcome, { label: string; tone: Tone }> = {
  raised: { label: 'Raised', tone: 'primary' },
  executed: { label: 'Executed', tone: 'teal' },
  dismissed: { label: 'Dismissed', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'neutral' },
  withheld: { label: 'Withheld by rule', tone: 'caution' },
  voided: { label: 'Voided', tone: 'danger' },
  updated: { label: 'Rule updated', tone: 'neutral' },
  synced: { label: 'Synced', tone: 'neutral' },
  engaged: { label: 'Locked', tone: 'danger' },
  released: { label: 'Released', tone: 'neutral' },
  failed: { label: 'Failed', tone: 'danger' },
};

export function OutcomeBadge({ outcome }: { outcome: AuditOutcome }) {
  const o = OUTCOMES[outcome];
  return <Badge tone={o.tone}>{o.label}</Badge>;
}

export const KIND_LABEL: Record<AuditKind, string> = {
  suggestion: 'Suggestion',
  execution: 'Execution',
  rule: 'Rule change',
  system: 'System',
  'kill-switch': 'Kill switch',
};

export const ACTOR_LABEL = { agent: 'Agent', user: 'You', system: 'System' } as const;
