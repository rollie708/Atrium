/*
 * Seeded price and equity history for the mock desk.
 *
 * The live book only knows the present, so charts get a history generated backwards from the current
 * value: a seeded random walk with gentle mean reversion. The same seed always gives the same path,
 * so a chart does not reshuffle between renders or visits; the newest point is then kept live.
 */

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32 */
function rng(seed: string) {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(r: () => number) {
  const u = Math.max(r(), 1e-9);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * r());
}

/**
 * `n` values, oldest first, ending exactly at `end`.
 * `vol` is the per-step relative volatility; `drift` the average relative change per step (forward in time).
 */
export function seededPath(seed: string, end: number, n: number, vol: number, drift = 0): number[] {
  const r = rng(seed);
  const out = new Array<number>(n);
  out[n - 1] = end;
  let v = end;
  for (let i = n - 2; i >= 0; i--) {
    // Walking backwards: undo the drift, add noise, and lean back toward `end` so the path stays plausible.
    const revert = 0.015 * (end / v - 1);
    v = v / (1 + drift) * (1 + vol * gauss(r) + revert);
    out[i] = v;
  }
  return out;
}

export interface SeriesPoint {
  t: number;
  v: number;
}

export type Range = '24h' | '7d' | '30d';

export const RANGES: Record<Range, { label: string; points: number; stepMs: number; vol: number; drift: number }> = {
  '24h': { label: '24H', points: 97, stepMs: 15 * 60_000, vol: 0.0016, drift: 0.00008 },
  '7d': { label: '7D', points: 169, stepMs: 60 * 60_000, vol: 0.0035, drift: 0.0002 },
  '30d': { label: '30D', points: 121, stepMs: 6 * 60 * 60_000, vol: 0.0085, drift: 0.0009 },
};

/** Timestamps a path so its last point is `now`. */
export function withTimes(values: number[], stepMs: number, now: number): SeriesPoint[] {
  const n = values.length;
  return values.map((v, i) => ({ t: now - (n - 1 - i) * stepMs, v }));
}
