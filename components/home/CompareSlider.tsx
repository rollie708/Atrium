'use client';

import { useCallback, useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { CHAINS } from '@/lib/chains';
import { cn } from '@/lib/cn';
import type { Chain } from '@/lib/types';

interface Venue {
  chain: Chain;
  title: string;
  /** Instrument, optional side (shown from sm up), amount */
  rows: [string, string | null, string][];
  total: string;
  gap: string;
}

const VENUES: Venue[] = [
  {
    chain: 'hyperliquid',
    title: 'Hyperliquid account',
    rows: [
      ['ETH-PERP', 'long', '182.40'],
      ['BTC-PERP', 'long', '5.18'],
      ['SOL-PERP', 'short', '2,410'],
      ['HYPE-PERP', 'long', '14,820'],
    ],
    total: '$900,512 account value',
    gap: 'Spot hedges on other chains not visible',
  },
  {
    chain: 'solana',
    title: 'Solana wallet',
    rows: [
      ['SOL', null, '3,184.27'],
      ['JUP', null, '48,210.5'],
      ['USDC', null, '96,205.66'],
    ],
    total: '$792,457 balance',
    gap: 'No leverage or funding context',
  },
  {
    chain: 'ethereum',
    title: 'Ethereum wallet',
    rows: [
      ['ETH', null, '64.318'],
      ['AAVE', null, '412.60'],
      ['USDC', null, '251,912.18'],
    ],
    total: '$600,761 balance',
    gap: 'Not netted against the ETH perp',
  },
  {
    chain: 'base',
    title: 'Base wallet',
    rows: [
      ['AERO', null, '21,405.0'],
      ['USDC', null, '18,440.09'],
    ],
    total: '$41,716 balance',
    gap: 'A fourth tab, a fourth total',
  },
];

const BOOK: { chain: Chain; pair: string; side: string; size: string; lev: string; liq: string; share: string; flag?: 'danger' | 'caution' }[] = [
  { chain: 'hyperliquid', pair: 'ETH-PERP', side: 'Long', size: '$636.2K', lev: '7.78x', liq: '11.1%', share: '27.2%', flag: 'danger' },
  { chain: 'hyperliquid', pair: 'SOL-PERP', side: 'Short', size: '$496.2K', lev: '4.00x', liq: '21.9%', share: '21.2%', flag: 'caution' },
  { chain: 'hyperliquid', pair: 'BTC-PERP', side: 'Long', size: '$505.0K', lev: '4.41x', liq: '21.7%', share: '21.6%' },
  { chain: 'solana', pair: 'SOL', side: 'Spot', size: '$655.7K', lev: '—', liq: '—', share: '6.8%' },
  { chain: 'ethereum', pair: 'ETH', side: 'Spot', size: '$224.4K', lev: '—', liq: '—', share: '9.6%' },
  { chain: 'base', pair: 'AERO', side: 'Spot', size: '$23.3K', lev: '—', liq: '—', share: '1.0%' },
];

function Fragmented() {
  return (
    <div className="absolute inset-0 bg-elevated px-3 pb-3 pt-14 sm:px-8 sm:pb-8 sm:pt-16">
      <div className="grid h-full grid-cols-2 gap-2.5 sm:gap-5">
        {VENUES.map((v, i) => (
          <div
            key={v.chain}
            className={cn(
              'flex min-w-0 flex-col overflow-hidden rounded-lg border border-line-strong/70 bg-surface',
              i % 2 === 1 && 'sm:translate-y-5',
              i > 1 && 'sm:-translate-x-2',
            )}
          >
            <div className="flex items-center gap-2 border-b border-line px-2.5 py-2 sm:px-3">
              <span className="size-2 shrink-0 rounded-[2px]" style={{ backgroundColor: CHAINS[v.chain].color }} />
              <span className="truncate text-[12px] text-muted sm:text-[12.5px]">{v.title}</span>
            </div>
            <ul className="flex-1 px-2.5 py-1.5 sm:px-3">
              {v.rows.map(([name, side, amount]) => (
                <li key={name} className="flex justify-between gap-2 py-[3px] text-[12px] tabular-nums text-faint">
                  <span className="truncate">
                    {name}
                    {side && <span className="hidden sm:inline"> {side}</span>}
                  </span>
                  <span>{amount}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-line px-2.5 py-2 sm:px-3">
              <p className="text-[12px] leading-snug tabular-nums text-muted">{v.total}</p>
              <p className="mt-0.5 hidden text-[12px] font-medium text-ink sm:block">{v.gap}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Unified() {
  return (
    <div className="absolute inset-0 bg-surface px-3 pb-3 pt-14 sm:px-8 sm:pb-8 sm:pt-16">
      <div className="flex h-full flex-col">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-line pb-4">
          <div>
            <p className="text-[12px] text-faint">Unified book, 4 chains</p>
            <p className="mt-0.5 text-[26px] font-semibold tracking-[-0.035em] tabular-nums text-ink sm:text-[34px]">$2,335,479.33</p>
          </div>
          <dl className="flex gap-6 text-[12.5px]">
            <div>
              <dt className="text-faint">Risk score</dt>
              <dd className="mt-0.5 tabular-nums text-ink">
                65 <span className="font-semibold text-ink">Elevated</span>
              </dd>
            </div>
            <div className="hidden sm:block">
              <dt className="text-faint">Portfolio leverage</dt>
              <dd className="mt-0.5 tabular-nums text-ink">1.37x</dd>
            </div>
            <div className="hidden md:block">
              <dt className="text-faint">Rules checked</dt>
              <dd className="mt-0.5 tabular-nums text-ink">6 of 6, 2s ago</dd>
            </div>
          </dl>
        </div>
        <table className="mt-2 w-full text-[12px] sm:text-[13px]">
          <thead>
            <tr className="text-left text-[12px] text-faint">
              <th className="py-2 font-normal">Pair</th>
              <th className="hidden py-2 font-normal sm:table-cell">Side</th>
              <th className="py-2 text-right font-normal">Size</th>
              <th className="hidden py-2 text-right font-normal md:table-cell">Leverage</th>
              <th className="hidden py-2 text-right font-normal md:table-cell">Liq. distance</th>
              <th className="py-2 text-right font-normal">Share</th>
            </tr>
          </thead>
          <tbody>
            {BOOK.map((r) => (
              <tr key={r.pair + r.chain} className="border-t border-line tabular-nums">
                <td className="py-2">
                  <span className="flex items-center gap-2 text-ink">
                    <span className="size-2 rounded-[2px]" style={{ backgroundColor: CHAINS[r.chain].color }} />
                    {r.pair}
                  </span>
                </td>
                <td className="hidden py-2 text-muted sm:table-cell">{r.side}</td>
                <td className="py-2 text-right text-ink">{r.size}</td>
                <td className="hidden py-2 text-right text-muted md:table-cell">{r.lev}</td>
                <td className="hidden py-2 text-right md:table-cell">
                  <span className={r.flag === 'danger' ? 'border-b-[1.5px] border-dashed border-ink text-ink' : 'text-muted'}>{r.liq}</span>
                </td>
                <td className="py-2 text-right">
                  <span className={r.flag === 'danger' ? 'rounded-[4px] bg-ink px-1.5 py-0.5 font-semibold text-white' : 'text-muted'}>{r.share}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-bg px-3.5 py-3">
          <p className="text-[12.5px] text-ink sm:text-[13px]">
            <span className="mr-2 inline-flex items-center gap-1.5 rounded bg-ink px-1.5 py-0.5 text-[12px] font-semibold text-white">
              <span className="size-1.5 rounded-[1px] bg-white" />
              Critical
            </span>
            Reduce ETH-PERP by 25%. Awaiting your approval.
          </p>
          <span className="hidden gap-2 sm:flex" aria-hidden>
            <span className="rounded-md px-2.5 py-1 text-[12px] text-muted">Dismiss</span>
            <span className="rounded-md bg-primary px-3 py-1 text-[12px] font-semibold text-ink">Approve</span>
          </span>
        </div>
      </div>
    </div>
  );
}

const clamp = (p: number) => Math.min(96, Math.max(4, p));

/**
 * Drag, tap, or use the arrow keys on the handle to wipe between a fragmented view and the unified book.
 *
 * Built for phones: the wipe moves three layers by transform only (the clipping layer, its counter-shifted
 * content, and the handle rail), written straight to the DOM once per frame, so dragging never re-renders
 * React or repaints the tables. On touch, a vertical swipe scrolls the page as usual; the wipe only takes
 * over once the finger moves sideways, or when the handle itself is grabbed. A tap jumps to that point.
 */
export function CompareSlider() {
  const box = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const withLabel = useRef<HTMLSpanElement>(null);
  const pos = useRef(50);
  const frame = useRef(0);
  const glide = useRef(0);
  const target = useRef<number | null>(null);
  const touched = useRef(false);
  const gesture = useRef<{ id: number; x: number; y: number; mode: 'pending' | 'drag'; left: number; width: number } | null>(
    null,
  );

  /** Writes transforms only. The slider's ARIA value is announced when a move settles, not every frame. */
  const paint = useCallback((p: number) => {
    pos.current = p;
    if (clip.current) clip.current.style.transform = `translateX(${p}%)`;
    if (inner.current) inner.current.style.transform = `translateX(${-p}%)`;
    if (rail.current) rail.current.style.transform = `translateX(${p}%)`;
    if (withLabel.current) withLabel.current.style.opacity = p > 88 ? '0' : '1';
  }, []);

  const announce = useCallback(() => {
    const h = handle.current;
    if (!h) return;
    h.setAttribute('aria-valuenow', String(Math.round(pos.current)));
    h.setAttribute('aria-valuetext', `${Math.round(100 - pos.current)}% unified book shown`);
  }, []);

  /** Coalesces pointer events into one paint per frame. */
  const queue = useCallback(
    (p: number) => {
      cancelAnimationFrame(glide.current);
      target.current = clamp(p);
      if (frame.current) return;
      frame.current = requestAnimationFrame(() => {
        frame.current = 0;
        if (target.current != null) paint(target.current);
        target.current = null;
      });
    },
    [paint],
  );

  /** Eases to a point (used for taps and the intro hint). */
  const glideTo = useCallback(
    (to: number, ms = 360) => {
      cancelAnimationFrame(glide.current);
      const from = pos.current;
      const start = performance.now();
      const step = (t: number) => {
        const k = Math.min(1, (t - start) / ms);
        paint(from + (clamp(to) - from) * (1 - Math.pow(1 - k, 4)));
        if (k < 1) glide.current = requestAnimationFrame(step);
        else announce();
      };
      glide.current = requestAnimationFrame(step);
    },
    [paint, announce],
  );

  // The slider's box is measured once per gesture, so moves never force a layout read.
  const percentAt = (clientX: number) => {
    const g = gesture.current;
    if (g) return ((clientX - g.left) / g.width) * 100;
    const r = box.current?.getBoundingClientRect();
    return r ? ((clientX - r.left) / r.width) * 100 : pos.current;
  };

  const setLayers = (moving: boolean) => {
    for (const el of [clip.current, inner.current, rail.current]) if (el) el.style.willChange = moving ? 'transform' : '';
  };

  // One sweep when the slider first comes into view, so it reads as draggable.
  useEffect(() => {
    const el = box.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        const start = performance.now();
        const tick = (t: number) => {
          if (touched.current) return;
          const k = Math.min(1, (t - start) / 1600);
          paint(50 - Math.sin(k * Math.PI) * 14);
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      cancelAnimationFrame(frame.current);
      cancelAnimationFrame(glide.current);
    };
  }, [paint]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    touched.current = true;
    const onHandle = (e.target as HTMLElement).closest('[role="slider"]') != null;
    // Mouse and the handle drag at once; a finger elsewhere waits to see which way it moves.
    const mode = e.pointerType === 'mouse' || onHandle ? 'drag' : 'pending';
    const r = e.currentTarget.getBoundingClientRect();
    gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, mode, left: r.left, width: r.width };
    if (mode === 'drag') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setLayers(true);
      if (!onHandle) queue(percentAt(e.clientX));
    }
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (g.mode === 'pending') {
      const dx = Math.abs(e.clientX - g.x);
      const dy = Math.abs(e.clientY - g.y);
      if (dy > 10 && dy > dx) {
        gesture.current = null; // a scroll; let the page have it
        return;
      }
      if (dx < 8) return;
      g.mode = 'drag';
      e.currentTarget.setPointerCapture(e.pointerId);
      setLayers(true);
    }
    queue(percentAt(e.clientX));
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (g && g.id === e.pointerId && g.mode === 'pending') glideTo(percentAt(e.clientX));
    else announce();
    gesture.current = null;
    setLayers(false);
  };

  const onKey = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 10 : 4;
    const p = pos.current;
    if (e.key === 'ArrowLeft') paint(clamp(p - step));
    else if (e.key === 'ArrowRight') paint(clamp(p + step));
    else if (e.key === 'Home') paint(4);
    else if (e.key === 'End') paint(96);
    else return;
    touched.current = true;
    cancelAnimationFrame(glide.current);
    announce();
    e.preventDefault();
  };

  return (
    <div
      ref={box}
      className="relative h-[560px] cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[18px] border-2 border-ink bg-surface [-webkit-tap-highlight-color:transparent] sm:h-[540px]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        gesture.current = null;
        setLayers(false);
      }}
    >
      <Fragmented />
      {/* Clip by transform: the layer slides right and its content slides back by the same amount. */}
      <div ref={clip} className="absolute inset-0 overflow-hidden" style={{ transform: 'translateX(50%)' }}>
        <div ref={inner} className="absolute inset-0" style={{ transform: 'translateX(-50%)' }}>
          <Unified />
        </div>
      </div>

      <span className="pointer-events-none absolute left-3 top-4 rounded-md bg-ink px-2.5 py-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-white sm:left-6">
        Without Atrium
      </span>
      <span
        ref={withLabel}
        className="pointer-events-none absolute right-3 top-4 rounded-md bg-primary px-2.5 py-1 text-[12px] font-semibold uppercase tracking-[0.06em] text-ink transition-opacity duration-200 sm:right-6"
      >
        With Atrium
      </span>

      {/* Full-width rail, so translateX(n%) moves the divider and handle to n% of the slider. */}
      <div ref={rail} className="pointer-events-none absolute inset-0" style={{ transform: 'translateX(50%)' }}>
        <div className="absolute inset-y-0 left-0 w-[3px] -translate-x-1/2 bg-primary" aria-hidden />
        <button
          ref={handle}
          type="button"
          role="slider"
          aria-label="Compare four separate views with the unified book"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={50}
          aria-valuetext="50% unified book shown"
          onKeyDown={onKey}
          className="pointer-events-auto absolute left-0 top-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 touch-none items-center justify-center rounded-full bg-primary text-ink shadow-raised ring-4 ring-white sm:size-12"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M7 6 3 10l4 4M13 6l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
    </div>
  );
}
