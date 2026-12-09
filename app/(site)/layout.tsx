import type { ReactNode } from 'react';
import { RouteTransition } from '@/components/motion/RouteTransition';
import { SiteFooter } from '@/components/site/SiteFooter';
import { SiteHeader } from '@/components/site/SiteHeader';

/** Marketing pages share a persistent header; the content and footer transition between routes. */
export default function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <SiteHeader />
      <RouteTransition>
        {children}
        <SiteFooter />
      </RouteTransition>
    </>
  );
}
