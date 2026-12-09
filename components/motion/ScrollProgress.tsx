'use client';

import { motion, useScroll, useSpring } from 'framer-motion';
import { cn } from '@/lib/cn';

/** Reading progress for the whole page, drawn as a teal rule that grows from the left. */
export function ScrollProgress({ className }: { className?: string }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 40, restDelta: 0.001 });
  return <motion.div aria-hidden className={cn('h-[3px] origin-left bg-primary', className)} style={{ scaleX }} />;
}
