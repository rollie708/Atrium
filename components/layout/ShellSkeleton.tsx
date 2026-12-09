import { Skeleton } from '@/components/ui/Skeleton';

/** Shown while wallet libraries load and the session restores. Mirrors the shell so nothing jumps. */
export function ShellSkeleton() {
  return (
    <div className="min-h-dvh" aria-busy="true" aria-label="Loading Atrium">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-ink px-4 pt-5 lg:flex">
        <Skeleton className="mb-8 h-7 w-28" />
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-9 w-full" />
          ))}
        </div>
      </aside>
      <div className="lg:pl-60">
        <div className="flex h-16 items-center gap-6 border-b border-line px-4 sm:px-6 lg:px-10">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="hidden h-8 w-28 sm:block" />
          <Skeleton className="ml-auto h-9 w-28" />
        </div>
        <div className="mx-auto max-w-[1400px] px-4 pt-8 sm:px-6 lg:px-10">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="mt-3 h-4 w-80 max-w-full" />
          <Skeleton className="mt-8 h-36 w-full rounded-[14px]" />
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            <Skeleton className="h-80 rounded-[14px] lg:col-span-7" />
            <Skeleton className="h-80 rounded-[14px] lg:col-span-5" />
          </div>
        </div>
      </div>
    </div>
  );
}
