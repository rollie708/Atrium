'use client';

import { motion } from 'framer-motion';
import { useEffect, useId, useRef } from 'react';
import { cn } from '@/lib/cn';
import { springHover, springLayout } from '@/lib/motion';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  count?: number;
  dot?: string;
}

interface SegmentedControlProps<T extends string> {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
}

export function SegmentedControl<T extends string>({ options, value, onChange, label, className }: SegmentedControlProps<T>) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);

  // On narrow screens the options scroll sideways. Fade whichever edge has more options behind it.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const left = el.scrollLeft > 1;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      el.dataset.more = left && right ? 'both' : left ? 'left' : right ? 'right' : '';
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      ro?.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className={cn(
        'flex max-w-full items-center gap-0.5 overflow-x-auto overscroll-x-contain rounded-[10px] border border-line bg-elevated/70 p-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden',
        'data-[more=right]:[mask-image:linear-gradient(to_right,#000_calc(100%-40px),transparent)]',
        'data-[more=left]:[mask-image:linear-gradient(to_left,#000_calc(100%-40px),transparent)]',
        'data-[more=both]:[mask-image:linear-gradient(to_right,transparent,#000_40px,#000_calc(100%-40px),transparent)]',
        className,
      )}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <motion.button
            key={o.value}
            type="button"
            whileTap={{ scale: 0.96 }}
            transition={springHover}
            role="radio"
            aria-checked={active}
            onClick={() => onChange(o.value)}
            className={cn(
              'relative flex h-11 shrink-0 items-center gap-2 rounded-lg px-3.5 text-[14px] font-medium transition-colors duration-150 sm:h-8 sm:px-3 sm:text-[13px]',
              active ? 'text-ink' : 'text-muted hover:text-ink',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${id}`}
                className="absolute inset-0 rounded-lg border border-line bg-surface shadow-panel"
                transition={springLayout}
              />
            )}
            <span className="relative flex items-center gap-2">
              {o.dot && <span className="size-1.5 rounded-full" style={{ backgroundColor: o.dot }} />}
              {o.label}
              {o.count != null && <span className="tabular-nums text-faint">{o.count}</span>}
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}
