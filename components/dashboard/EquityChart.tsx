'use client';

import { motion } from 'framer-motion';
import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from 'react';
import { BLEED } from '@/components/ui/Panel';
import { Skeleton } from '@/components/ui/Skeleton';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { cn } from '@/lib/cn';
import { fmtSignedPct, fmtSignedUsd, fmtUsd, fmtUsdCompact } from '@/lib/format';
import { ease } from '@/lib/motion';
import { RANGES, seededPath, withTimes, type Range } from '@/lib/series';
import { useAtriumStore } from '@/store/useAtriumStore';

const PAD = { top: 14, right: 58, bottom: 28, left: 0 };

function niceStep(span: number, count: number) {
  const raw = span / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const n = raw / mag;
  return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * mag;
}

function tickLabel(t: number, range: Range) {
  const d = new Date(t);
  if (range === '24h') return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (range === '7d') return d.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' });
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function tipLabel(t: number, range: Range) {
  const d = new Date(t);
  const time = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (range === '24h') return time;
  return `${d.toLocaleDateString('en-US', { weekday: range === '7d' ? 'short' : undefined, month: 'short', day: 'numeric' })}, ${time}`;
}

/**
 * Equity over 24 hours, 7 days or 30 days. One teal series with a faint area beneath, a recessive
 * grid, and a crosshair that follows the pointer or a finger (horizontal scrubs read the chart;
 * vertical swipes still scroll the page). The newest point tracks the live book.
 */
export function EquityChart({ className }: { className?: string }) {
  const ready = useAtriumStore((s) => s.deskStatus === 'ready');
  const equity = useAtriumStore((s) => s.portfolio.totalEquity);
  const now = useAtriumStore((s) => s.lastTickAt);
  const address = useAtriumStore((s) => s.address) ?? 'sample';
  const [range, setRange] = useState<Range>('24h');
  const [hover, setHover] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const gradient = useId().replace(/:/g, '');
  const clip = `${gradient}-clip`;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, [ready]);

  // History is generated once per range from the equity at that moment; the last point stays live.
  const anchors = useRef<Partial<Record<Range, number[]>>>({});
  const cfg = RANGES[range];
  if (ready && equity > 0 && !anchors.current[range]) {
    anchors.current[range] = seededPath(`equity:${address}:${range}`, equity, cfg.points, cfg.vol, cfg.drift);
  }
  const base = anchors.current[range];
  const points = useMemo(
    () => (base ? withTimes([...base.slice(0, -1), equity], cfg.stepMs, now || Date.now()) : []),
    [base, equity, cfg.stepMs, now],
  );

  const first = points[0]?.v ?? 0;
  const last = points[points.length - 1]?.v ?? 0;
  const change = last - first;
  const changePct = first ? (change / first) * 100 : 0;
  const up = change >= 0;

  const geo = useMemo(() => {
    const { w, h } = size;
    if (!points.length || w < 40 || h < 40) return null;
    const pw = w - PAD.left - PAD.right;
    const ph = h - PAD.top - PAD.bottom;
    let min = Math.min(...points.map((p) => p.v));
    let max = Math.max(...points.map((p) => p.v));
    const minSpan = last * 0.004;
    if (max - min < minSpan) {
      const mid = (max + min) / 2;
      min = mid - minSpan / 2;
      max = mid + minSpan / 2;
    }
    const padY = (max - min) * 0.12;
    min -= padY;
    max += padY;
    const step = niceStep(max - min, 4);
    const ticks: number[] = [];
    for (let v = Math.ceil(min / step) * step; v <= max; v += step) ticks.push(v);
    const x = (i: number) => PAD.left + (i / (points.length - 1)) * pw;
    const y = (v: number) => PAD.top + (1 - (v - min) / (max - min)) * ph;
    const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join('');
    const area = `${line}L${x(points.length - 1).toFixed(1)},${PAD.top + ph}L${x(0).toFixed(1)},${PAD.top + ph}Z`;
    const xTicks = w < 520 ? [0, 0.5, 1] : [0, 0.25, 0.5, 0.75, 1];
    return { pw, ph, x, y, line, area, ticks, xTicks, w, h };
  }, [size, points, last]);

  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!geo) return;
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left - PAD.left;
    const i = Math.round((px / geo.pw) * (points.length - 1));
    setHover(Math.max(0, Math.min(points.length - 1, i)));
  };

  const shown = hover != null ? points[hover] : points[points.length - 1];
  const shownChange = shown ? shown.v - first : 0;

  return (
    <section
      aria-label="Equity chart"
      className={cn('flex flex-col overflow-hidden rounded-[14px] border border-line bg-surface', BLEED, className)}
    >
      <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 px-4 pt-5 sm:px-6">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-muted">
            Equity{hover != null && shown ? `, ${tipLabel(shown.t, range)}` : `, past ${cfg.label === '24H' ? '24 hours' : cfg.label === '7D' ? '7 days' : '30 days'}`}
          </p>
          {ready && shown ? (
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-[30px] font-semibold leading-tight tracking-[-0.035em] tabular-nums text-ink sm:text-[34px]">
                {fmtUsd(shown.v, 0)}
              </span>
              <span className={cn('text-[15px] font-semibold tabular-nums', shownChange >= 0 ? 'text-primary-strong' : 'text-ink')}>
                {shownChange >= 0 ? '▲' : '▼'} {fmtSignedUsd(shownChange, 0)}
                <span className="ml-1.5 font-medium opacity-80">{fmtSignedPct(first ? (shownChange / first) * 100 : 0, 2)}</span>
              </span>
            </div>
          ) : (
            <Skeleton className="mt-2 h-9 w-56" />
          )}
        </div>
        <SegmentedControl
          label="Chart range"
          value={range}
          onChange={(r) => {
            setRange(r);
            setHover(null);
          }}
          options={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: RANGES[r].label }))}
        />
      </header>

      <div
        ref={box}
        className="relative mx-4 mt-3 h-[220px] touch-pan-y select-none sm:mx-6 sm:h-[280px] lg:h-[300px]"
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
        onPointerCancel={() => setHover(null)}
      >
        {geo && ready && (
          <svg
            width={geo.w}
            height={geo.h}
            className="absolute inset-0 block"
            role="img"
            aria-label={`Equity ${up ? 'rose' : 'fell'} ${fmtSignedPct(changePct, 2)} over the past ${cfg.label}, from ${fmtUsd(first, 0)} to ${fmtUsd(last, 0)}.`}
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0D9488" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#0D9488" stopOpacity="0" />
              </linearGradient>
              <clipPath id={clip}>
                {/* Draws the series in from the left whenever the range changes. */}
                <motion.rect
                  key={range}
                  x={0}
                  y={0}
                  width={geo.w}
                  height={geo.h}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.9, ease }}
                  style={{ originX: 0, originY: 0 }}
                />
              </clipPath>
            </defs>
            {geo.ticks.map((v) => (
              <g key={v}>
                <line x1={0} x2={geo.pw} y1={geo.y(v)} y2={geo.y(v)} stroke="var(--color-line)" strokeDasharray="2 4" />
                <text x={geo.w - 6} y={geo.y(v) + 4} textAnchor="end" fontSize="12" fill="var(--color-faint)" className="tabular-nums">
                  {fmtUsdCompact(v)}
                </text>
              </g>
            ))}
            {geo.xTicks.map((f) => {
              const i = Math.round(f * (points.length - 1));
              return (
                <text
                  key={f}
                  x={geo.x(i)}
                  y={geo.h - 8}
                  textAnchor={f === 0 ? 'start' : f === 1 ? 'end' : 'middle'}
                  fontSize="12"
                  fill="var(--color-faint)"
                >
                  {f === 1 ? 'Now' : tickLabel(points[i].t, range)}
                </text>
              );
            })}
            <g clipPath={`url(#${clip})`}>
              <path d={geo.area} fill={`url(#${gradient})`} />
              <path d={geo.line} fill="none" stroke="#0D9488" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
            </g>
            {hover != null && (
              <g pointerEvents="none">
                <line x1={geo.x(hover)} x2={geo.x(hover)} y1={PAD.top} y2={PAD.top + geo.ph} stroke="var(--color-line-strong)" />
                <circle cx={geo.x(hover)} cy={geo.y(points[hover].v)} r={5} fill="#0D9488" stroke="var(--color-surface)" strokeWidth={2} />
              </g>
            )}
            {hover == null && (
              <circle
                cx={geo.x(points.length - 1)}
                cy={geo.y(last)}
                r={4}
                fill="#0D9488"
                stroke="var(--color-surface)"
                strokeWidth={2}
              />
            )}
          </svg>
        )}
        {!ready && <Skeleton className="absolute inset-x-4 bottom-8 top-2 sm:inset-x-6" />}
      </div>
    </section>
  );
}
