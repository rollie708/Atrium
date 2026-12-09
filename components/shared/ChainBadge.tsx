import { CHAINS } from '@/lib/chains';
import { cn } from '@/lib/cn';
import type { Chain } from '@/lib/types';

interface ChainBadgeProps {
  chain: Chain;
  variant?: 'full' | 'short' | 'dot';
  /** Ink text at 14px instead of muted 13px */
  strong?: boolean;
  className?: string;
}

export function ChainBadge({ chain, variant = 'full', strong = false, className }: ChainBadgeProps) {
  const meta = CHAINS[chain];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 whitespace-nowrap',
        strong ? 'text-[14px] text-ink' : 'text-[13px] text-muted',
        className,
      )}
      title={meta.name}
    >
      <span className="size-2 shrink-0 rounded-[3px]" style={{ backgroundColor: meta.color }} aria-hidden />
      {variant === 'full' && meta.name}
      {variant === 'short' && meta.short}
      {variant === 'dot' && <span className="sr-only">{meta.name}</span>}
    </span>
  );
}
