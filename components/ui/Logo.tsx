import { MARK_PATH, MARK_RATIO, MARK_VIEWBOX } from '@/lib/brand';
import { cn } from '@/lib/cn';

/** The official Atrium mark. `size` is its height in pixels; colour follows `currentColor`. */
export function LogoMark({ size = 28, className, title }: { size?: number; className?: string; title?: string }) {
  return (
    <svg
      height={size}
      width={Math.round(size * MARK_RATIO * 100) / 100}
      viewBox={MARK_VIEWBOX}
      className={cn('shrink-0 text-primary', className)}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} />
    </svg>
  );
}

export function Logo({
  className,
  size = 26,
  inverse = false,
}: {
  className?: string;
  size?: number;
  /** White wordmark for black or teal grounds */
  inverse?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark size={size} className={inverse ? 'text-primary' : 'text-primary'} />
      <span
        className={cn(
          'text-[15px] font-semibold uppercase leading-none tracking-[0.2em]',
          inverse ? 'text-white' : 'text-ink',
        )}
      >
        Atrium
      </span>
    </span>
  );
}
