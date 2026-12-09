import type { Transition, Variants } from 'framer-motion';

/*
 * Atrium motion language.
 * Weighted and decisive: things arrive with momentum and settle, they never bounce.
 * Everything here animates transform and opacity only.
 */

/** Quint-out. Decelerates firmly with no overshoot. The default for UI and page transitions. */
export const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Reveal curve for headlines. Peaks about 2% past the target at two-thirds of the
 * duration, then settles, so masked lines land with weight rather than stopping dead.
 */
export const easeReveal: [number, number, number, number] = [0.18, 1, 0.3, 1.08];

export const DURATION = {
  fast: 0.18,
  base: 0.26,
  slow: 0.5,
  page: 0.5,
  reveal: 0.9,
} as const;

export const baseTransition: Transition = { duration: DURATION.base, ease };

/** Hover and press feedback on interactive elements. */
export const springHover: Transition = { type: 'spring', stiffness: 400, damping: 25 };

/** Shared-layout moves (active nav, selected rows, list reflow). Overdamped: no wobble. */
export const springLayout: Transition = { type: 'spring', stiffness: 380, damping: 38, mass: 0.9 };

/** Figures that count to a new value. Overdamped so a number never overshoots its true value. */
export const springNumber = { stiffness: 90, damping: 22, mass: 1 } as const;

/** Every section reveals once, 100px after it enters the viewport. */
export const VIEWPORT = { once: true, margin: '-100px' } as const;

export const fadeRise: Variants = {
  hidden: { opacity: 0, y: 8 },
  show: { opacity: 1, y: 0, transition: baseTransition },
};

export const fade: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: baseTransition },
};

/** Body copy and supporting blocks. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 36 },
  show: { opacity: 1, y: 0, transition: { duration: 0.85, ease } },
};

/** Figures and media: grow into place from slightly small. */
export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.95, ease: easeReveal } },
};

/** List rows that read left to right: they slide in from the left edge. */
export const slideIn: Variants = {
  hidden: { opacity: 0, x: -48 },
  show: { opacity: 1, x: 0, transition: { duration: 0.8, ease } },
};

/** A line or word rising out of its mask. The mask itself is an overflow-hidden parent. */
export const maskLine: Variants = {
  hidden: { y: '115%' },
  show: { y: '0%', transition: { duration: DURATION.reveal, ease: easeReveal } },
};

/** Parent that releases its children one after another. */
export function staggerContainer(step = 0.08, delayChildren = 0): Variants {
  return {
    hidden: {},
    show: { transition: { staggerChildren: step, delayChildren } },
  };
}

/** @deprecated Use staggerContainer. Kept for the desk's existing call sites. */
export const stagger = staggerContainer;

/** Expanding detail. Opacity and a short rise; neighbours move with layout animation, not height. */
export const expand: Variants = {
  hidden: { opacity: 0, y: -8 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease } },
  exit: { opacity: 0, y: -4, transition: { duration: 0.16, ease } },
};

/** Route change: the old page settles back and fades, the new one rises in. */
export const pageTransition: Variants = {
  initial: { opacity: 0, y: 24 },
  enter: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.55, ease } },
  exit: { opacity: 0, scale: 0.98, transition: { duration: 0.4, ease } },
};

/** Agent suggestions: rise in one after another (inherited from the list's stagger). */
export const alertItem: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
};

/**
 * A resolved suggestion leaves to the right. Passed as an object, not a label: a label `exit`
 * would make each card control its own variants and drop it out of the list's stagger.
 */
export const alertExit = { opacity: 0, x: 24, transition: { duration: 0.32, ease } };
