import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'dark' | 'inverse' | 'contrast' | 'secondary' | 'ghost' | 'danger' | 'danger-solid';
export type ButtonSize = 'sm' | 'bar' | 'icon' | 'md' | 'lg' | 'xl';

const VARIANTS: Record<ButtonVariant, string> = {
  // Teal with near-black text (5.6:1). Hover shifts to black.
  primary: 'bg-primary text-on-primary hover:bg-ink hover:text-on-ink',
  dark: 'bg-ink text-on-ink hover:bg-primary hover:text-on-primary',
  // For teal and black grounds.
  inverse: 'bg-white text-[#0a0a0a] hover:bg-ink hover:text-on-ink',
  // For an ink-filled panel in either theme: the opposite of the panel.
  contrast: 'bg-on-ink text-ink hover:bg-primary hover:text-on-primary',
  secondary: 'border border-ink/15 bg-surface text-ink hover:border-ink',
  ghost: 'text-muted hover:bg-elevated hover:text-ink',
  danger: 'border border-ink bg-surface text-ink hover:bg-ink hover:text-on-ink',
  'danger-solid': 'bg-ink text-on-ink hover:bg-primary hover:text-on-primary',
};

const SIZES: Record<ButtonSize, string> = {
  sm: 'h-8 gap-1.5 px-3 text-[13px]',
  bar: 'h-9 gap-2 px-3.5 text-[13px]',
  icon: 'size-9 text-[13px]',
  md: 'h-11 gap-2 px-5 text-[14px]',
  lg: 'h-13 gap-2.5 px-7 text-[15px]',
  xl: 'h-16 gap-3 px-9 text-[16px]',
};

/**
 * Button styling, also used for links that look like buttons.
 * Colours change with a CSS transition. Links get CSS press feedback; the Button component
 * replaces it with a spring (`motion: true`), so the two never fight over transform.
 */
export function buttonClasses(
  variant: ButtonVariant = 'secondary',
  size: ButtonSize = 'md',
  className?: string,
  { motion = false }: { motion?: boolean } = {},
) {
  return cn(
    // `tap` extends the hit area to 44px on touch screens without changing the button's size.
    'tap relative inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-[10px] font-semibold',
    'transition-[background-color,border-color,color] duration-300 [transition-timing-function:var(--ease-out-quint)]',
    !motion && 'transition-[background-color,border-color,color,transform] active:scale-[0.98]',
    'disabled:pointer-events-none disabled:opacity-40',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}
