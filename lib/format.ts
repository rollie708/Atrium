const MINUS = '−';

const usdFormatters = new Map<number, Intl.NumberFormat>();
function usdFormatter(decimals: number) {
  let f = usdFormatters.get(decimals);
  if (!f) {
    f = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    usdFormatters.set(decimals, f);
  }
  return f;
}

/** $1,234.56 — negatives use a true minus sign. */
export function fmtUsd(value: number, decimals = 2): string {
  const s = usdFormatter(decimals).format(Math.abs(value));
  return value < 0 ? `${MINUS}${s}` : s;
}

/** +$1,234.56 / −$1,234.56 */
export function fmtSignedUsd(value: number, decimals = 2): string {
  const s = usdFormatter(decimals).format(Math.abs(value));
  if (Math.abs(value) < 0.005) return s;
  return value < 0 ? `${MINUS}${s}` : `+${s}`;
}

/** $2.42M / $918.4K for compact contexts */
export function fmtUsdCompact(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? MINUS : '';
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
  if (abs >= 10_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  return `${sign}${usdFormatter(0).format(abs)}`;
}

export function fmtNum(value: number, decimals = 2): string {
  const s = Math.abs(value).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return value < 0 ? `${MINUS}${s}` : s;
}

export function fmtPct(value: number, decimals = 2): string {
  return `${fmtNum(value, decimals)}%`;
}

export function fmtSignedPct(value: number, decimals = 2): string {
  if (Math.abs(value) < Math.pow(10, -decimals) / 2) return `${fmtNum(0, decimals)}%`;
  return value < 0 ? `${fmtNum(value, decimals)}%` : `+${fmtNum(value, decimals)}%`;
}

export function priceDecimals(price: number): number {
  if (price >= 10_000) return 1;
  if (price >= 100) return 2;
  if (price >= 10) return 3;
  return 4;
}

export function fmtPrice(price: number): string {
  return fmtNum(price, priceDecimals(price));
}

export function sizeDecimals(asset: string): number {
  switch (asset) {
    case 'BTC':
      return 4;
    case 'ETH':
      return 3;
    case 'SOL':
    case 'AAVE':
      return 2;
    default:
      return 1;
  }
}

export function fmtSize(size: number, asset: string): string {
  return fmtNum(size, sizeDecimals(asset));
}

/** Hourly funding fraction to "0.0125%" */
export function fmtFunding(rate: number): string {
  const pct = rate * 100;
  const s = Math.abs(pct).toFixed(4);
  return `${rate < 0 ? MINUS : ''}${s}%`;
}

export function fmtLeverage(value: number): string {
  return `${value.toFixed(value >= 10 ? 1 : 2)}x`;
}

export function shortAddress(address: string | null | undefined): string {
  if (!address) return '';
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

const timeFmt = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});
const shortTimeFmt = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});
const dayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

export function fmtTime(ts: number): string {
  return timeFmt.format(ts);
}

export function fmtShortTime(ts: number): string {
  return shortTimeFmt.format(ts);
}

export function fmtRelative(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ts) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.floor(h / 24);
  return `${d} d ago`;
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function fmtDayLabel(ts: number, now = Date.now()): string {
  const diff = Math.round((startOfDay(now) - startOfDay(ts)) / 86_400_000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return dayFmt.format(ts);
}

export function dayKey(ts: number): number {
  return startOfDay(ts);
}
