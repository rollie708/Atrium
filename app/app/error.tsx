'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { buttonClasses } from '@/components/ui/buttonStyles';

export default function DeskError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-6 py-24 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-danger/10 text-danger">
        <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden>
          <path d="M10 6v5M10 14v.01" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <circle cx="10" cy="10" r="7.25" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </span>
      <h1 className="mt-5 text-xl font-medium tracking-[-0.02em]">This view failed to load</h1>
      <p className="mt-2 text-sm leading-6 text-muted">
        Your positions and the agent are unaffected. Reload the view, or go back to the overview.
        {error.digest && <span className="mt-2 block font-mono text-[12px] text-faint">Reference {error.digest}</span>}
      </p>
      <div className="mt-6 flex gap-2">
        <Button variant="primary" onClick={reset}>
          Reload view
        </Button>
        <Link href="/app" className={buttonClasses('secondary', 'md')}>
          Go to overview
        </Link>
      </div>
    </div>
  );
}
