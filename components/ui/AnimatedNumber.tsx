'use client';

import { animate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { springNumber } from '@/lib/motion';

interface AnimatedNumberProps {
  value: number;
  format: (v: number) => string;
  className?: string;
  /** Tint behind the figure when it changes: teal for a change for the better, ink for the worse. */
  flash?: boolean;
  /** Whether a rising value is good news (equity, PnL) or bad news (leverage, risk score). */
  polarity?: 'up-good' | 'up-bad';
  /** Use `teal` when the figure sits on a teal ground. */
  surface?: 'light' | 'teal';
}

const FLASH: Record<'light' | 'teal', { good: string; bad: string }> = {
  light: { good: 'data-[dir=good]:bg-primary/25', bad: 'data-[dir=bad]:bg-ink/10' },
  teal: { good: 'data-[dir=good]:bg-white/25', bad: 'data-[dir=bad]:bg-ink/12' },
};

/**
 * A figure that springs to each new value. The spring is overdamped, so the number never
 * overshoots its true value. The text is written straight to the DOM on each frame, so a
 * moving figure costs no React renders; the tint is a separate layer that only fades.
 */
export function AnimatedNumber({
  value,
  format,
  className,
  flash = true,
  surface = 'light',
  polarity = 'up-good',
}: AnimatedNumberProps) {
  const textRef = useRef<HTMLSpanElement>(null);
  const tintRef = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const target = useMotionValue(value);
  const spring = useSpring(target, springNumber);
  const formatRef = useRef(format);
  formatRef.current = format;
  const previous = useRef(value);
  // React renders the first value once; after that the spring owns the text node.
  const [initialText] = useState(() => format(value));
  // Off-screen figures jump straight to their value: no per-frame text layout nobody can see.
  const onScreen = useRef(true);
  useEffect(() => {
    const el = textRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver((entries) => {
      onScreen.current = entries.some((e) => e.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(
    () =>
      spring.on('change', (v) => {
        if (textRef.current) textRef.current.textContent = formatRef.current(v);
      }),
    [spring],
  );

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    if (from === value) return;
    if (reduce || !onScreen.current) {
      target.jump(value);
      spring.jump(value);
      return;
    }
    target.set(value);
    const tint = tintRef.current;
    if (!flash || !tint) return;
    tint.dataset.dir = value > from === (polarity === 'up-good') ? 'good' : 'bad';
    animate(tint, { opacity: [0, 1, 0] }, { duration: 0.9, times: [0, 0.18, 1], ease: 'easeOut' });
  }, [value, reduce, flash, polarity, spring, target]);

  return (
    <span className={cn('relative inline-block tabular-nums', className)}>
      {flash && (
        <span
          ref={tintRef}
          aria-hidden
          className={cn(
            'pointer-events-none absolute -inset-x-1.5 -inset-y-0.5 rounded-[6px] opacity-0',
            FLASH[surface].good,
            FLASH[surface].bad,
          )}
        />
      )}
      <span ref={textRef} className="relative">
        {initialText}
      </span>
    </span>
  );
}
