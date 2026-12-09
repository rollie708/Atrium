'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { cn } from '@/lib/cn';
import { ease } from '@/lib/motion';
import { useToastStore } from '@/store/useToastStore';
import { IconCheck, IconInfo, IconX } from './Icons';

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:inset-x-auto sm:right-0 sm:items-end sm:p-6"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6, transition: { duration: 0.16 } }}
            transition={{ duration: 0.26, ease }}
            className="pointer-events-auto flex w-full max-w-[380px] items-start gap-3 rounded-xl border border-line bg-surface p-4 shadow-raised"
          >
            <span
              className={cn(
                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full',
                t.tone === 'success' && 'bg-primary text-ink',
                t.tone === 'info' && 'bg-primary-soft text-primary-strong',
                t.tone === 'danger' && 'bg-ink text-on-ink',
              )}
            >
              {t.tone === 'success' ? <IconCheck size={13} /> : <IconInfo size={13} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-ink">{t.title}</p>
              {t.detail && <p className="mt-0.5 text-[13px] leading-5 text-muted">{t.detail}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="tap relative -mr-1 -mt-1 rounded-md p-1 text-faint transition-colors hover:text-ink"
            >
              <IconX size={14} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
