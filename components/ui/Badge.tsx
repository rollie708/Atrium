import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type Tone = 'neutral' | 'primary' | 'teal' | 'success' | 'caution' | 'danger';

/** Two colours only: severity reads through fill weight. Solid black is the strongest signal. */
const TONES: Record<Tone, string> = {
  neutral: 'bg-elevated text-muted',
  primary: 'bg-primary-soft text-primary-strong',
  teal: 'bg-primary text-ink',
  success: 'bg-primary-soft text-primary-strong',
  caution: 'border border-ink/60 text-ink',
  danger: 'bg-ink text-on-ink',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[12px] font-medium leading-none',
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-muted',
  primary: 'text-primary-strong',
  teal: 'text-primary-strong',
  success: 'text-primary-strong',
  caution: 'text-ink',
  danger: 'text-ink',
};

export const TONE_BG: Record<Tone, string> = {
  neutral: 'bg-faint',
  primary: 'bg-primary',
  teal: 'bg-primary',
  success: 'bg-primary',
  caution: 'bg-muted',
  danger: 'bg-ink',
};
