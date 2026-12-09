'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { IconLock, IconPower } from '@/components/ui/Icons';
import { cn } from '@/lib/cn';
import { fmtShortTime } from '@/lib/format';
import { ease, springHover } from '@/lib/motion';
import { useAtriumStore } from '@/store/useAtriumStore';
import { toast } from '@/store/useToastStore';

const HOLD_MS = 1200;

/** Press and hold to confirm. Works with pointer, Space and Enter. */
function HoldToConfirm({ onConfirm, label }: { onConfirm: () => void; label: string }) {
  const [progress, setProgress] = useState(0);
  const frame = useRef<number | null>(null);
  const start = useRef<number | null>(null);
  const done = useRef(false);

  const stop = useCallback(() => {
    if (frame.current) cancelAnimationFrame(frame.current);
    frame.current = null;
    start.current = null;
    if (!done.current) setProgress(0);
  }, []);

  const begin = useCallback(() => {
    if (start.current != null || done.current) return;
    start.current = performance.now();
    const loop = (t: number) => {
      const p = Math.min(1, (t - (start.current ?? t)) / HOLD_MS);
      setProgress(p);
      if (p >= 1) {
        done.current = true;
        frame.current = null;
        onConfirm();
        return;
      }
      frame.current = requestAnimationFrame(loop);
    };
    frame.current = requestAnimationFrame(loop);
  }, [onConfirm]);

  useEffect(() => () => stop(), [stop]);

  const text = progress >= 1 ? 'Engaged' : progress > 0 ? 'Keep holding' : label;

  return (
    <button
      type="button"
      data-autofocus
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        begin();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          begin();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stop();
      }}
      onContextMenu={(e) => e.preventDefault()}
      className="relative h-12 w-full touch-none select-none overflow-hidden rounded-[10px] border border-ink bg-surface text-[15px] font-semibold text-ink sm:w-auto sm:min-w-[220px]"
      aria-label={`${label}. Press and hold for one second.`}
    >
      <span className="relative flex items-center justify-center gap-2 px-5">
        <IconPower size={16} />
        {text}
      </span>
      {/*
        The black fill slides in from the left by transform. Its white label is counter-shifted by the
        same amount, so the label stays put and is revealed as the fill passes over it.
      */}
      <span
        className="absolute inset-0 overflow-hidden bg-ink"
        style={{ transform: `translateX(${(progress - 1) * 100}%)` }}
        aria-hidden
      >
        <span
          className="absolute inset-0 flex items-center justify-center gap-2 px-5 text-on-ink"
          style={{ transform: `translateX(${(1 - progress) * 100}%)` }}
        >
          <IconPower size={16} />
          {text}
        </span>
      </span>
    </button>
  );
}

function useKillSwitchDialogs() {
  const [engageOpen, setEngageOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const pending = useAtriumStore((s) => s.alerts.filter((a) => a.status === 'pending').length);
  const activate = useAtriumStore((s) => s.activateKillSwitch);
  const release = useAtriumStore((s) => s.releaseKillSwitch);

  const onEngage = useCallback(() => {
    window.setTimeout(() => {
      activate();
      setEngageOpen(false);
      toast.danger('Kill switch engaged', 'Agent execution is halted on every connector.');
    }, 260);
  }, [activate]);

  const dialogs = (
    <>
      <Dialog
        open={engageOpen}
        onClose={() => setEngageOpen(false)}
        tone="danger"
        title="Engage the kill switch?"
        description="Atrium stops all agent execution on every connector until you release it."
      >
        <ul className="space-y-2.5 text-sm leading-6 text-muted">
          <li className="flex gap-3">
            <span className="mt-2.5 h-px w-3 shrink-0 bg-ink" />
            <span>
              {pending > 0
                ? `${pending} pending ${pending === 1 ? 'suggestion is' : 'suggestions are'} voided and logged.`
                : 'No suggestions are pending. New ones are held until release.'}
            </span>
          </li>
          <li className="flex gap-3">
            <span className="mt-2.5 h-px w-3 shrink-0 bg-ink" />
            <span>Approvals are disabled. Monitoring and the audit log keep running.</span>
          </li>
          <li className="flex gap-3">
            <span className="mt-2.5 h-px w-3 shrink-0 bg-ink" />
            <span>Open positions are not closed. Manage them on the venue if you need to.</span>
          </li>
        </ul>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="ghost" onClick={() => setEngageOpen(false)}>
            Cancel
          </Button>
          <HoldToConfirm label="Hold to engage" onConfirm={onEngage} />
        </div>
      </Dialog>
      <Dialog
        open={releaseOpen}
        onClose={() => setReleaseOpen(false)}
        title="Release the kill switch?"
        description="The agent resumes checks immediately and can raise new suggestions. Nothing executes without your approval."
        footer={
          <>
            <Button variant="ghost" onClick={() => setReleaseOpen(false)}>
              Keep locked
            </Button>
            <Button
              variant="primary"
              data-autofocus
              onClick={() => {
                release();
                setReleaseOpen(false);
                toast.success('Kill switch released', 'Execution is available again.');
              }}
            >
              Release lock
            </Button>
          </>
        }
      />
    </>
  );

  return { dialogs, openEngage: () => setEngageOpen(true), openRelease: () => setReleaseOpen(true) };
}

/** Top bar control. Always visible; red when locked. */
export function KillSwitch({ compact = false }: { compact?: boolean }) {
  const active = useAtriumStore((s) => s.isKillSwitchActive);
  const { dialogs, openEngage, openRelease } = useKillSwitchDialogs();

  return (
    <>
      {/* The control swaps state with a quick scale-and-fade, so engaging the lock reads as a change of state. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={active ? 'locked' : 'open'}
          className="inline-flex"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.85 }}
          transition={{ duration: 0.2, ease }}
        >
          {active ? (
            <motion.button
              type="button"
              onClick={openRelease}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={springHover}
              className={cn(
                'inline-flex h-9 items-center justify-center gap-2 rounded-[10px] bg-ink text-[13px] font-semibold text-on-ink transition-colors hover:bg-primary hover:text-on-primary',
                compact ? 'w-9' : 'px-3',
              )}
              aria-label="Execution locked. Release kill switch"
            >
              <IconLock size={15} />
              {!compact && 'Execution locked'}
            </motion.button>
          ) : (
            <Button variant="danger" size={compact ? 'icon' : 'bar'} onClick={openEngage} aria-label="Kill switch">
              <IconPower size={15} />
              {!compact && 'Kill switch'}
            </Button>
          )}
        </motion.span>
      </AnimatePresence>
      {dialogs}
    </>
  );
}

/** Settings panel version with status and history. */
export function KillSwitchPanel() {
  const active = useAtriumStore((s) => s.isKillSwitchActive);
  const at = useAtriumStore((s) => s.killSwitchAt);
  const { dialogs, openEngage, openRelease } = useKillSwitchDialogs();

  return (
    <div
      className={cn(
        '@container rounded-xl border p-5',
        active ? 'border-ink bg-ink text-on-ink' : 'border-line bg-bg',
      )}
    >
      <div className="flex flex-col gap-4 @md:flex-row @md:items-center @md:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              'mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg',
              active ? 'bg-on-ink text-ink' : 'bg-ink text-on-ink',
            )}
          >
            {active ? <IconLock size={16} /> : <IconPower size={16} />}
          </span>
          <div>
            <p className={cn('text-[15px] font-semibold', active ? 'text-on-ink' : 'text-ink')}>
              {active ? 'Execution is locked' : 'Execution is available'}
            </p>
            <p className={cn('mt-0.5 text-[13px] leading-5', active ? 'text-on-ink/70' : 'text-muted')}>
              {active
                ? `Engaged at ${at ? fmtShortTime(at) : 'unknown time'}. The agent is monitoring only.`
                : 'One action halts every connector and voids pending suggestions.'}
            </p>
          </div>
        </div>
        {active ? (
          <Button variant="contrast" onClick={openRelease}>
            Release lock
          </Button>
        ) : (
          <Button variant="danger" onClick={openEngage}>
            <IconPower size={15} />
            Engage kill switch
          </Button>
        )}
      </div>
      {dialogs}
    </div>
  );
}
