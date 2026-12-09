'use client';

import { LayoutGroup, motion } from 'framer-motion';
import { useCallback, useState, type ReactNode } from 'react';
import { RouteTransition } from '@/components/motion/RouteTransition';
import { useLiveFeed } from '@/hooks/useLiveFeed';
import { springLayout } from '@/lib/motion';
import { LockBanner } from './LockBanner';
import { MobileNav } from './MobileNav';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

export function AppShell({ children }: { children: ReactNode }) {
  useLiveFeed();
  const [navOpen, setNavOpen] = useState(false);
  const closeNav = useCallback(() => setNavOpen(false), []);

  return (
    <div className="min-h-dvh">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:rounded-md focus:bg-elevated focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <Sidebar className="fixed inset-y-0 left-0 z-30 hidden w-60 lg:flex" />
      <MobileNav open={navOpen} onClose={closeNav} />
      <div className="lg:pl-60">
        <TopBar onMenu={() => setNavOpen(true)} />
        {/* Banner and page share a layout group: when the banner appears, the page glides down. */}
        <LayoutGroup>
          <LockBanner />
          <motion.main
            id="main"
            layout="position"
            transition={{ layout: springLayout }}
            className="mx-auto w-full max-w-[1400px] px-4 pb-20 pt-6 sm:px-6 lg:px-10 lg:pt-8"
          >
            <RouteTransition>{children}</RouteTransition>
          </motion.main>
        </LayoutGroup>
      </div>
    </div>
  );
}
