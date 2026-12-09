import { cn } from '@/lib/cn';
import { X_HANDLE, X_URL } from '@/lib/brand';

/*
 * The X logo, from Simple Icons (simpleicons.org, CC0). X's brand guidelines allow it as a link to an
 * account; it is used only that way here. Colour follows currentColor.
 */
export function XLogo({ size = 16, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className={cn('shrink-0', className)}>
      <path
        fill="currentColor"
        d="M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z"
      />
    </svg>
  );
}

const LABEL = `Atrium on X, ${X_HANDLE} (opens in a new tab)`;

/**
 * A quiet square icon button that links to @atriumdesk. Hover or keyboard focus brings up the handle
 * in a small label; on touch screens a tap simply opens the profile.
 */
export function XIconLink({
  placement = 'below',
  size = 'md',
  className,
}: {
  placement?: 'below' | 'above';
  size?: 'md' | 'sm';
  className?: string;
}) {
  return (
    <a
      href={X_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={LABEL}
      className={cn(
        'tap group relative flex shrink-0 items-center justify-center rounded-[10px] border border-ink/15 text-ink',
        'transition-[color,border-color,background-color] duration-300 [transition-timing-function:var(--ease-out-quint)]',
        'hover:border-primary hover:text-primary-strong focus-visible:border-primary focus-visible:text-primary-strong',
        size === 'md' ? 'size-11' : 'size-8 rounded-lg',
        className,
      )}
    >
      <XLogo size={size === 'md' ? 16 : 13} />
      <span
        aria-hidden
        className={cn(
          'pointer-events-none absolute left-1/2 z-50 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-2.5 py-1.5 text-[12.5px] font-semibold leading-none text-on-ink opacity-0',
          'transition-[opacity,transform] duration-200 [transition-timing-function:var(--ease-out-quint)]',
          'group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100',
          placement === 'below' ? 'top-full mt-2.5 -translate-y-1' : 'bottom-full mb-2.5 translate-y-1',
        )}
      >
        {X_HANDLE}
      </span>
    </a>
  );
}
