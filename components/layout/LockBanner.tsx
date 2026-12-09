'use client';

import { AnimatePresence, motion } from 'framer-motion';
import Link from 'next/link';
import { IconLock } from '@/components/ui/Icons';
import { fmtShortTime } from '@/lib/format';
import { ease } from '@/lib/motion';
import { useAtriumStore } from '@/store/useAtriumStore';

export function LockBanner() {
  const active = useAtriumStore((s) => s.isKillSwitchActive);
  const at = useAtriumStore((s) => s.killSwitchAt);
  return (
    // The banner slides down from under the top bar; the page below follows by layout animation
    // (see AppShell), so nothing animates height.
    <motion.div layout="position" className="overflow-hidden">
      <AnimatePresence initial={false}>
        {active && (
          <motion.div
            initial={{ y: '-100%', opacity: 0 }}
            animate={{ y: '0%', opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.36, ease }}
            className="bg-ink text-on-ink"
          >
            <div className="mx-auto flex max-w-[1400px] flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 text-[13px] sm:px-6 lg:px-10">
              <IconLock size={15} className="text-primary" />
              <span className="font-semibold">Execution locked{at ? ` since ${fmtShortTime(at)}` : ''}.</span>
              <span className="opacity-75">The agent is monitoring only. Suggestions resume when you release the lock.</span>
              <Link href="/app/settings#kill-switch" className="link-draw tap relative ml-auto font-semibold">
                Manage in Settings
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
