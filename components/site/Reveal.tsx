'use client';

import { motion, type Variants } from 'framer-motion';
import { Fragment, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { fade, fadeUp, maskLine, scaleIn, slideIn, staggerContainer, VIEWPORT } from '@/lib/motion';

export type RevealVariant = 'fadeUp' | 'scaleIn' | 'slideIn' | 'fade';

const VARIANTS: Record<RevealVariant, Variants> = { fadeUp, scaleIn, slideIn, fade };

/** Adds a delay to a variant set's `show` state without touching the shared definition. */
function delayed(v: Variants, delay: number): Variants {
  if (!delay) return v;
  const show = v.show as { transition?: object };
  return { ...v, show: { ...show, transition: { ...show.transition, delay } } } as Variants;
}

/**
 * Reveals a block once, 100px after it enters the viewport.
 * `fadeUp` for copy, `scaleIn` for figures and media, `slideIn` for rows that read across.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  as = 'div',
  variant = 'fadeUp',
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
  as?: 'div' | 'li';
  variant?: RevealVariant;
}) {
  const props = {
    className,
    variants: delayed(VARIANTS[variant], delay),
    initial: 'hidden',
    whileInView: 'show',
    viewport: VIEWPORT,
  } as const;
  return as === 'li' ? <motion.li {...props}>{children}</motion.li> : <motion.div {...props}>{children}</motion.div>;
}

/** A list whose items enter one after another when it scrolls into view. Pair with StaggerItem. */
export function Stagger({
  children,
  className,
  as = 'div',
  step = 0.08,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'ul' | 'ol' | 'dl';
  step?: number;
  delay?: number;
}) {
  const props = {
    className,
    variants: staggerContainer(step, delay),
    initial: 'hidden',
    whileInView: 'show',
    viewport: VIEWPORT,
  } as const;
  if (as === 'ul') return <motion.ul {...props}>{children}</motion.ul>;
  if (as === 'ol') return <motion.ol {...props}>{children}</motion.ol>;
  if (as === 'dl') return <motion.dl {...props}>{children}</motion.dl>;
  return <motion.div {...props}>{children}</motion.div>;
}

/** Child of Stagger. Inherits the parent's hidden/show state, so it needs no trigger of its own. */
export function StaggerItem({
  children,
  className,
  as = 'div',
  variant = 'fadeUp',
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'li';
  variant?: RevealVariant;
}) {
  const v = VARIANTS[variant];
  return as === 'li' ? (
    <motion.li variants={v} className={className}>
      {children}
    </motion.li>
  ) : (
    <motion.div variants={v} className={className}>
      {children}
    </motion.div>
  );
}

/* Masks leave room for descenders below and for the reveal curve's small overshoot above. */
const LINE_MASK = 'block overflow-hidden pt-[0.06em] -mt-[0.06em] pb-[0.1em] -mb-[0.1em]';
const WORD_MASK = 'inline-block overflow-hidden pt-[0.06em] -mt-[0.06em] pb-[0.1em] -mb-[0.1em] align-top';

/**
 * Headline that rises out of a mask. Lines (or words) are staggered and land on a
 * curve that settles about 2% past its mark, so they arrive with weight.
 * `onView` waits until the block is 100px into the viewport; otherwise it plays on mount.
 */
export function MaskLines({
  lines,
  className,
  lineClassName,
  delay = 0,
  onView = false,
  by = 'line',
  step,
}: {
  lines: ReactNode[];
  className?: string;
  lineClassName?: (index: number) => string | undefined;
  delay?: number;
  onView?: boolean;
  /** Split string lines into words that rise one by one */
  by?: 'line' | 'word';
  step?: number;
}) {
  const trigger = onView
    ? ({ initial: 'hidden', whileInView: 'show', viewport: VIEWPORT } as const)
    : ({ initial: 'hidden', animate: 'show' } as const);
  return (
    <motion.span
      className={cn('block', className)}
      variants={staggerContainer(step ?? (by === 'word' ? 0.055 : 0.1), delay)}
      {...trigger}
    >
      {lines.map((line, i) =>
        by === 'word' && typeof line === 'string' ? (
          <span key={i} className={cn('block', lineClassName?.(i))}>
            {line.split(' ').map((word, j, words) => (
              <Fragment key={j}>
                <span className={WORD_MASK}>
                  <motion.span className="inline-block" variants={maskLine}>
                    {word}
                  </motion.span>
                </span>
                {j < words.length - 1 ? ' ' : null}
              </Fragment>
            ))}
          </span>
        ) : (
          <span key={i} className={LINE_MASK}>
            <motion.span className={cn('block', lineClassName?.(i))} variants={maskLine}>
              {line}
            </motion.span>
          </span>
        ),
      )}
    </motion.span>
  );
}
