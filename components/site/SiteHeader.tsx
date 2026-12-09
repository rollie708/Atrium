'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Magnetic } from '@/components/motion/Magnetic';
import { ScrollProgress } from '@/components/motion/ScrollProgress';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Logo } from '@/components/ui/Logo';
import { XIconLink } from '@/components/ui/XLink';
import { cn } from '@/lib/cn';

const LINKS = [
  { href: '/#product', label: 'Product' },
  { href: '/#how', label: 'How it works' },
  { href: '/architecture', label: 'Architecture' },
  { href: '/#faq', label: 'Questions' },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 border-b-2 bg-surface transition-[border-color] duration-300',
        scrolled ? 'border-ink' : 'border-transparent',
      )}
    >
      <div className="mx-auto flex h-20 max-w-[1240px] items-center gap-10 px-5 sm:px-8">
        <Link href="/" className="tap relative rounded-md" aria-label="Atrium home">
          <Logo size={30} />
        </Link>
        <nav aria-label="Site" className="hidden items-center gap-7 md:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={pathname === l.href ? 'page' : undefined}
              className="link-draw pb-0.5 text-[14px] font-semibold text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <XIconLink />
          <Magnetic max={8}>
            <Link href="/app" className={buttonClasses('dark', 'md', 'uppercase tracking-[0.06em]')}>
              Access app
            </Link>
          </Magnetic>
        </div>
      </div>
      <ScrollProgress className="absolute inset-x-0 -bottom-[2px]" />
    </header>
  );
}
