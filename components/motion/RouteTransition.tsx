'use client';

import { AnimatePresence, motion, PresenceContext, useIsPresent } from 'framer-motion';
import { LayoutRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { usePathname } from 'next/navigation';
import { useContext, useRef, type ReactNode } from 'react';
import { pageTransition } from '@/lib/motion';

/**
 * Holds the outgoing route's tree still while it animates out. Without this the App Router
 * swaps the page content underneath the exit animation.
 *
 * It also clears the presence context for the page. Only the wrapper below takes part in the
 * route transition: the page's own entrances still play on first load (AnimatePresence's
 * initial={false} would otherwise block every initial animation inside it), and its own exit
 * props stay scoped to the AnimatePresence blocks they live in.
 */
function FrozenRouter({ children }: { children: ReactNode }) {
  const context = useContext(LayoutRouterContext);
  const isPresent = useIsPresent();
  const frozen = useRef(context);
  if (isPresent) frozen.current = context;
  return (
    <LayoutRouterContext.Provider value={frozen.current}>
      <PresenceContext.Provider value={null}>{children}</PresenceContext.Provider>
    </LayoutRouterContext.Provider>
  );
}

/**
 * Route transition. The outgoing page fades and settles to 98% scale, then the incoming page rises in.
 * `scope="area"` keys on site versus desk only, so moving between desk pages keeps the shell mounted.
 */
export function RouteTransition({
  children,
  scope = 'page',
  className,
}: {
  children: ReactNode;
  scope?: 'page' | 'area';
  className?: string;
}) {
  const pathname = usePathname() ?? '/';
  const key = scope === 'area' ? (pathname.startsWith('/app') ? 'desk' : 'site') : pathname;
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={key}
        className={className}
        variants={pageTransition}
        initial="initial"
        animate="enter"
        exit="exit"
        style={{ transformOrigin: '50% 0px' }}
      >
        <FrozenRouter>{children}</FrozenRouter>
      </motion.div>
    </AnimatePresence>
  );
}
