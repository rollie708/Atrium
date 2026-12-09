import Link from 'next/link';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { Logo } from '@/components/ui/Logo';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo />
      <h1 className="mt-10 text-[28px] font-medium tracking-[-0.03em]">This page does not exist</h1>
      <p className="mt-2 max-w-sm text-[15px] leading-6 text-muted">The address may be mistyped, or the page has moved.</p>
      <div className="mt-8 flex gap-2">
        <Link href="/app" className={buttonClasses('primary', 'md')}>
          Open the desk
        </Link>
        <Link href="/" className={buttonClasses('secondary', 'md')}>
          Go to the home page
        </Link>
      </div>
    </main>
  );
}
