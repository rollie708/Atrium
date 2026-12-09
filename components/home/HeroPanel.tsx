'use client';

import { motion, type MotionValue } from 'framer-motion';
import { useEffect, useState } from 'react';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { LogoMark } from '@/components/ui/Logo';
import { fmtPct, fmtUsd } from '@/lib/format';
import { ease, easeReveal } from '@/lib/motion';

const ROWS = [
  { pair: 'ETH-PERP', venue: 'Hyperliquid', share: 27.2, flag: true },
  { pair: 'BTC-PERP', venue: 'Hyperliquid', share: 21.6 },
  { pair: 'SOL', venue: 'Solana', share: 6.8 },
];

function seed() {
  const pts: number[] = [];
  let v = 0.55;
  for (let i = 0; i < 48; i++) {
    v += (Math.sin(i * 0.7) + (i % 5) * 0.1 - 0.2) * 0.03;
    pts.push(Math.min(0.9, Math.max(0.1, v)));
  }
  return pts;
}

/** The hero's teal block: the mark, and the book it stands for, quietly alive. */
export function HeroPanel({ markY }: { markY?: MotionValue<number> }) {
  const [equity, setEquity] = useState(2_335_479.33);
  const [pts, setPts] = useState(seed);

  useEffect(() => {
    const id = window.setInterval(() => {
      setEquity((e) => e + (Math.random() - 0.48) * 1600);
      setPts((p) => {
        const last = p[p.length - 1];
        const next = Math.min(0.9, Math.max(0.1, last + (Math.random() - 0.5) * 0.08 + (0.55 - last) * 0.08));
        return [...p.slice(1), next];
      });
    }, 1400);
    return () => window.clearInterval(id);
  }, []);

  const path = pts.map((y, i) => `${i === 0 ? 'M' : 'L'}${(i / (pts.length - 1)) * 100} ${(1 - y) * 40}`).join(' ');

  return (
    <div className="relative flex h-full min-h-[560px] flex-col justify-between overflow-hidden bg-primary p-7 sm:p-10 lg:min-h-0 lg:p-12">
      {/* Three layers, one transform each: scroll parallax, entrance, and the slow breathing loop. */}
      <motion.div className="pointer-events-none absolute -right-6 top-6 lg:-right-12 lg:top-8" style={markY ? { y: markY } : undefined} aria-hidden>
        <motion.div
          initial={{ opacity: 0, x: 60, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 1.3, delay: 0.25, ease: easeReveal }}
        >
          <div className="animate-[breathe-slow_9s_ease-in-out_infinite] motion-reduce:animate-none">
            <LogoMark size={170} className="text-white lg:hidden" />
            <LogoMark size={360} className="hidden text-white lg:block" />
          </div>
        </motion.div>
      </motion.div>

      <div className="relative flex items-center gap-2.5 text-[13px] font-semibold text-ink">
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-live rounded-full bg-white" />
          <span className="relative size-2 rounded-full bg-white" />
        </span>
        Live book
      </div>

      <motion.div
        className="relative mt-auto"
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.55, ease }}
      >
        <p className="text-[13px] font-semibold text-ink">Unified equity, 4 chains</p>
        <AnimatedNumber
          value={equity}
          surface="teal"
          format={(v) => fmtUsd(v)}
          className="mt-1 block text-[38px] font-semibold leading-none tracking-[-0.045em] text-white sm:text-[54px]"
        />
        {/* The line draws in left to right: a teal cover slides off it, so only transform animates. */}
        <div className="relative mt-5 overflow-hidden">
          <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="block h-14 w-full" aria-hidden>
            <path d={path} fill="none" stroke="#ffffff" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          </svg>
          <motion.span
            className="absolute inset-0 bg-primary"
            initial={{ x: '0%' }}
            animate={{ x: '101%' }}
            transition={{ duration: 1.6, delay: 0.9, ease }}
            aria-hidden
          />
        </div>
        <ul className="mt-5 border-t-2 border-ink">
          {ROWS.map((r) => (
            <li key={r.pair} className="flex items-center justify-between border-b border-ink/20 py-2.5 text-[14px]">
              <span className="font-semibold text-ink">
                {r.pair} <span className="font-normal text-ink/70">{r.venue}</span>
              </span>
              <span className={r.flag ? 'rounded-[4px] bg-ink px-1.5 py-0.5 font-semibold tabular-nums text-white' : 'font-medium tabular-nums text-ink'}>
                {fmtPct(r.share, 1)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-[13.5px] font-medium text-ink">
          Suggested: reduce ETH-PERP by 25%. Waiting for your approval.
        </p>
      </motion.div>
    </div>
  );
}
