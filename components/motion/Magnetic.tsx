'use client';

import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { useRef, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { springHover } from '@/lib/motion';

/**
 * Pulls its child a few pixels toward the cursor, then springs back on leave.
 * Mouse only: touch and pen get the press feedback without the pull.
 */
export function Magnetic({
  children,
  className,
  strength = 0.3,
  max = 12,
}: {
  children: ReactNode;
  className?: string;
  /** Fraction of the cursor's offset from centre that the element follows */
  strength?: number;
  /** Furthest the element travels, in px */
  max?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const pullX = useMotionValue(0);
  const pullY = useMotionValue(0);
  // Overdamped: the element follows the cursor with weight and never wobbles.
  const x = useSpring(pullX, { stiffness: 300, damping: 30, mass: 0.6 });
  const y = useSpring(pullY, { stiffness: 300, damping: 30, mass: 0.6 });

  const onMove = (e: PointerEvent<HTMLSpanElement>) => {
    if (reduce || e.pointerType !== 'mouse' || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    // Measure from the resting centre, not the already-pulled one.
    const cx = r.left + r.width / 2 - x.get();
    const cy = r.top + r.height / 2 - y.get();
    const clamp = (v: number) => Math.max(-max, Math.min(max, v));
    pullX.set(clamp((e.clientX - cx) * strength));
    pullY.set(clamp((e.clientY - cy) * strength));
  };
  const onLeave = () => {
    pullX.set(0);
    pullY.set(0);
  };

  return (
    <motion.span
      ref={ref}
      className={cn('inline-flex', className)}
      style={{ x, y }}
      whileHover={reduce ? undefined : { scale: 1.03 }}
      whileTap={{ scale: 0.96 }}
      transition={springHover}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
    >
      {children}
    </motion.span>
  );
}
