import Link from 'next/link';
import { Logo, LogoMark } from '@/components/ui/Logo';
import { XLogo } from '@/components/ui/XLink';
import { X_HANDLE, X_URL } from '@/lib/brand';

const LINKS = [
  { href: '/#product', label: 'Product' },
  { href: '/#how', label: 'How it works' },
  { href: '/#rules', label: 'Risk rules' },
  { href: '/architecture', label: 'Architecture' },
  { href: '/#faq', label: 'Questions' },
  { href: '/app', label: 'Open the desk' },
];

export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden bg-ink text-white">
      <div className="mx-auto grid max-w-[1240px] gap-12 px-5 pb-12 pt-20 sm:px-8 md:grid-cols-[1fr_auto]">
        <div className="max-w-sm">
          <Logo inverse size={30} />
          <p className="mt-6 text-[15px] leading-[1.6] text-white/60">
            A multi-chain AI trading desk for traders who hold positions on more than one chain.
          </p>
          <a
            href={X_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="group mt-7 inline-flex min-h-11 items-center gap-3 text-[14px] font-medium text-white/75 transition-colors hover:text-white"
          >
            <span className="flex size-10 items-center justify-center rounded-[10px] border border-white/20 text-white transition-colors duration-300 group-hover:border-primary group-hover:bg-primary group-hover:text-[#0a0a0a]">
              <XLogo size={15} />
            </span>
            <span className="link-draw pb-0.5">{X_HANDLE}</span>
            <span className="sr-only">Atrium on X (opens in a new tab)</span>
          </a>
        </div>
        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-14 text-[15px] font-medium sm:gap-y-3 sm:text-[14px]">
            {LINKS.map((l) => (
              <li key={l.href}>
                {/* A full 44px row on phones; the underline still draws under the text only. */}
                <Link
                  href={l.href}
                  className="flex min-h-11 items-center text-white/75 transition-colors hover:text-white sm:min-h-0"
                >
                  <span className="link-draw pb-0.5">{l.label}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="border-t border-white/15 pt-6 text-[12.5px] leading-5 text-white/55 md:col-span-2">
          Atrium does not custody funds and cannot withdraw from connected accounts. Perpetual futures carry a risk of loss
          greater than the margin posted. Nothing on this site is investment advice.
        </p>
      </div>
      <div className="pointer-events-none absolute -bottom-16 right-8 opacity-[0.07]" aria-hidden>
        <LogoMark size={300} className="text-white" />
      </div>
    </footer>
  );
}
