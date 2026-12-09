import { scanForAlerts } from './agent';
import { computeTotals, liqPriceFor, mmrFor } from './risk';
import type {
  Alert,
  AuditEntry,
  CashBalance,
  ConnectorStatus,
  NotificationPrefs,
  Position,
  PriceState,
  RiskRule,
} from './types';

export const DEMO_ADDRESS = '0x7a3F9c2E41b85D06e1C4aB3f2d9E8705c1B64e2D';
export const DEMO_SOLANA = '7xKpR9vQ3TzD8nYwB5hLcF2uJmE6aGs4WqP1Q2mF';

export const DEFAULT_RULES: RiskRule[] = [
  {
    id: 'max-leverage',
    name: 'Max leverage per position',
    description: 'Highest leverage any single perp may carry, measured against its own margin.',
    value: 10,
    unit: 'x',
    min: 1,
    max: 25,
    step: 0.5,
    decimals: 1,
    direction: 'max',
  },
  {
    id: 'max-daily-loss',
    name: 'Max daily loss',
    description: 'Loss since the start of the day at which the agent stops proposing new risk.',
    value: 3,
    unit: '%',
    min: 0.5,
    max: 10,
    step: 0.25,
    decimals: 2,
    direction: 'max',
  },
  {
    id: 'max-position-size',
    name: 'Max position size',
    description: 'Largest share of equity one position may represent. Spot is netted against perp hedges.',
    value: 25,
    unit: '%',
    min: 5,
    max: 60,
    step: 1,
    decimals: 0,
    direction: 'max',
  },
  {
    id: 'funding-threshold',
    name: 'Funding rate alert',
    description: 'Hourly funding a position may pay before the agent suggests reducing it.',
    value: 0.005,
    unit: '%/h',
    min: 0.001,
    max: 0.03,
    step: 0.0005,
    decimals: 4,
    direction: 'max',
  },
  {
    id: 'liq-distance',
    name: 'Liquidation distance alert',
    description: 'Minimum gap between mark and liquidation price before the agent suggests reducing.',
    value: 10,
    unit: '%',
    min: 2,
    max: 40,
    step: 0.5,
    decimals: 1,
    direction: 'min',
  },
  {
    id: 'chain-concentration',
    name: 'Chain concentration limit',
    description: 'Largest share of gross exposure allowed on a single chain.',
    value: 75,
    unit: '%',
    min: 30,
    max: 100,
    step: 1,
    decimals: 0,
    direction: 'max',
  },
];

export const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  critical: true,
  approaching: true,
  executions: true,
  dailySummary: false,
  email: true,
  telegram: false,
};

const PRICES: Record<string, PriceState> = {
  BTC: { price: 97_412.0, anchor: 97_412.0, vol: 0.00045 },
  ETH: { price: 3_488.15, anchor: 3_488.15, vol: 0.0006 },
  SOL: { price: 205.91, anchor: 205.91, vol: 0.0008 },
  HYPE: { price: 33.912, anchor: 33.912, vol: 0.0011 },
  JUP: { price: 0.8417, anchor: 0.8417, vol: 0.001 },
  AAVE: { price: 301.74, anchor: 301.74, vol: 0.0007 },
  AERO: { price: 1.0874, anchor: 1.0874, vol: 0.0012 },
};

const MIN = 60_000;
const HOUR = 60 * MIN;

function perp(
  id: string,
  asset: string,
  side: 'long' | 'short',
  size: number,
  entry: number,
  margin: number,
  funding: number,
  openedAt: number,
): Position {
  return {
    id,
    chain: 'hyperliquid',
    venue: 'Hyperliquid',
    asset,
    symbol: `${asset}-PERP`,
    kind: 'perp',
    side,
    size,
    entryPrice: entry,
    markPrice: PRICES[asset].price,
    margin,
    liqPrice: liqPriceFor(side, entry, size, margin, mmrFor(asset)),
    fundingRate: funding,
    openedAt,
  };
}

function spot(
  id: string,
  chain: Position['chain'],
  venue: string,
  asset: string,
  size: number,
  entry: number,
  openedAt: number,
): Position {
  return {
    id,
    chain,
    venue,
    asset,
    symbol: asset,
    kind: 'spot',
    side: 'long',
    size,
    entryPrice: entry,
    markPrice: PRICES[asset].price,
    margin: 0,
    liqPrice: null,
    fundingRate: null,
    openedAt,
  };
}

function seedAudit(now: number): AuditEntry[] {
  const at = (minutesAgo: number) => now - minutesAgo * MIN;
  return [
    {
      id: 'au-1',
      timestamp: at(38),
      chain: 'hyperliquid',
      kind: 'execution',
      actor: 'user',
      title: 'Reduced HYPE-PERP by 25%',
      reasoning:
        'Approved by trader. Funding on HYPE-PERP had held above the 0.0050%/h threshold for four hourly prints. Margin stayed allocated, lowering leverage from 4.1x to 3.0x.',
      outcome: 'executed',
      details: [
        { label: 'Filled', value: '4,940.0 HYPE' },
        { label: 'Avg. price', value: '32.814' },
        { label: 'Fee', value: '$56.74' },
        { label: 'Realized', value: '+$7,646.18' },
      ],
      ref: '0x5d1e8a07c3f2',
    },
    {
      id: 'au-2',
      timestamp: at(41),
      chain: 'hyperliquid',
      kind: 'suggestion',
      actor: 'agent',
      title: 'Suggested trimming HYPE-PERP by 25%',
      reasoning:
        'Funding at 0.0058%/h against a 0.0050%/h threshold, costing about $910 a day. Position was 27.1% of equity. A 25% trim keeps the trade on and brings both inside limits.',
      outcome: 'raised',
    },
    {
      id: 'au-3',
      timestamp: at(72),
      chain: 'solana',
      kind: 'system',
      actor: 'system',
      title: 'Solana wallet synced',
      reasoning: 'Detected a deposit of 412.00 SOL. Balances now 3,184.27 SOL and 48,210.5 JUP in 7xKpR9…Q2mF.',
      outcome: 'synced',
    },
    {
      id: 'au-4',
      timestamp: at(126),
      chain: 'ethereum',
      kind: 'suggestion',
      actor: 'agent',
      title: 'Withheld a hedge on ETH spot',
      reasoning:
        'The agent considered shorting 64.3 ETH on Hyperliquid against ETH spot on Ethereum. It would have raised Hyperliquid to 77.4% of gross exposure, above your 75% chain concentration limit, so it was not proposed.',
      outcome: 'withheld',
    },
    {
      id: 'au-5',
      timestamp: at(342),
      chain: null,
      kind: 'rule',
      actor: 'user',
      title: 'Max leverage per position changed from 12.0x to 10.0x',
      reasoning: 'Edited from Risk rules. Applies to every open and future perp position.',
      outcome: 'updated',
    },
    {
      id: 'au-6',
      timestamp: at(11 * 60 + 14),
      chain: 'hyperliquid',
      kind: 'suggestion',
      actor: 'user',
      title: 'Dismissed: close ARB-PERP short',
      reasoning:
        'Funding moved against the short to 0.0071%/h. Trader dismissed the suggestion and closed the position manually on Hyperliquid 40 minutes later.',
      outcome: 'dismissed',
    },
    {
      id: 'au-7',
      timestamp: at(15 * 60 + 2),
      chain: 'hyperliquid',
      kind: 'execution',
      actor: 'user',
      title: 'Closed DOGE-PERP',
      reasoning:
        'Approved by trader. Liquidation distance had fallen to 6.8% against a 10% alert distance after a 9.2% move against the position.',
      outcome: 'executed',
      details: [
        { label: 'Filled', value: '1,284,000 DOGE' },
        { label: 'Avg. price', value: '0.3418' },
        { label: 'Fee', value: '$153.60' },
        { label: 'Realized', value: '−$21,904.37' },
      ],
      ref: '0x9b07c4e2a1d8',
    },
    {
      id: 'au-8',
      timestamp: at(15 * 60 + 6),
      chain: 'hyperliquid',
      kind: 'suggestion',
      actor: 'agent',
      title: 'Suggested closing DOGE-PERP',
      reasoning:
        'At 11.4x leverage, a further 6.8% move would liquidate the position. No partial reduction restored a safe distance at current margin.',
      outcome: 'raised',
    },
    {
      id: 'au-9',
      timestamp: at(26 * 60 + 40),
      chain: 'base',
      kind: 'suggestion',
      actor: 'agent',
      title: 'Suggestion expired: reduce AERO by 40%',
      reasoning:
        'No decision within 30 minutes. Spot suggestions expire so they are never executed against stale prices; the agent re-evaluates on the next check.',
      outcome: 'expired',
    },
    {
      id: 'au-10',
      timestamp: at(47 * 60 + 56),
      chain: null,
      kind: 'kill-switch',
      actor: 'user',
      title: 'Kill switch released',
      reasoning: 'Execution re-enabled from Settings after a four-minute drill.',
      outcome: 'released',
    },
    {
      id: 'au-11',
      timestamp: at(48 * 60),
      chain: null,
      kind: 'kill-switch',
      actor: 'user',
      title: 'Kill switch engaged',
      reasoning: 'Engaged from Settings. Agent execution halted on all connectors and two pending suggestions were voided.',
      outcome: 'engaged',
    },
    {
      id: 'au-12',
      timestamp: at(70 * 60 + 12),
      chain: 'base',
      kind: 'system',
      actor: 'system',
      title: 'Base connector added',
      reasoning: 'Read access granted for 0x7a3F…4e2D on Base. Found 21,405.0 AERO and 18,440.09 USDC.',
      outcome: 'synced',
    },
  ];
}

export interface Desk {
  prices: Record<string, PriceState>;
  positions: Position[];
  balances: CashBalance[];
  alerts: Alert[];
  auditLog: AuditEntry[];
  startOfDayEquity: number;
  connectors: ConnectorStatus[];
}

export function createDesk(address: string, rules: RiskRule[], now = Date.now()): Desk {
  const prices: Record<string, PriceState> = {};
  for (const [k, v] of Object.entries(PRICES)) prices[k] = { ...v };

  const positions: Position[] = [
    perp('p-btc', 'BTC', 'long', 5.184, 96_184.5, 108_020.0, 0.000042, now - 3 * 24 * HOUR - 4 * HOUR),
    perp('p-eth', 'ETH', 'long', 182.4, 3_612.8, 104_500.0, 0.000031, now - 26 * HOUR),
    perp('p-sol', 'SOL', 'short', 2_410, 212.36, 108_500.0, -0.000062, now - 5 * 24 * HOUR),
    perp('p-hype', 'HYPE', 'long', 14_820, 31.284, 128_600.0, 0.000019, now - 9 * 24 * HOUR),
    spot('s-sol', 'solana', 'Wallet', 'SOL', 3_184.27, 168.42, now - 41 * 24 * HOUR),
    spot('s-jup', 'solana', 'Wallet', 'JUP', 48_210.5, 0.9142, now - 18 * 24 * HOUR),
    spot('s-eth', 'ethereum', 'Wallet', 'ETH', 64.318, 2_948.1, now - 63 * 24 * HOUR),
    spot('s-aave', 'ethereum', 'Wallet', 'AAVE', 412.6, 284.11, now - 22 * 24 * HOUR),
    spot('s-aero', 'base', 'Wallet', 'AERO', 21_405, 1.231, now - 12 * 24 * HOUR),
  ];

  const balances: CashBalance[] = [
    { chain: 'hyperliquid', asset: 'USDC', amount: 412_806.37 },
    { chain: 'solana', asset: 'USDC', amount: 96_205.66 },
    { chain: 'ethereum', asset: 'USDC', amount: 251_912.18 },
    { chain: 'base', asset: 'USDC', amount: 18_440.09 },
  ];

  const { equity } = computeTotals(positions, balances);
  const startOfDayEquity = equity / (1 - 0.0142);

  const ages = [4, 13, 27, 34];
  const alerts = scanForAlerts({ positions, balances, rules, existing: [], suppressed: {}, now }).map(
    (a, i) => {
      const createdAt = now - (ages[i] ?? 40) * MIN;
      return { ...a, createdAt, id: `${a.id.replace(/-\d+$/, '')}-${createdAt}` };
    },
  );

  const raised: AuditEntry[] = alerts.map((a) => ({
    id: `au-raise-${a.id}`,
    timestamp: a.createdAt,
    chain: a.chain,
    kind: 'suggestion',
    actor: 'agent',
    title: `Suggested: ${a.action.label}`,
    reasoning: a.summary,
    outcome: 'raised',
  }));

  const connectors: ConnectorStatus[] = [
    { chain: 'hyperliquid', state: 'synced', lastSync: now, account: address },
    { chain: 'solana', state: 'synced', lastSync: now, account: DEMO_SOLANA },
    { chain: 'ethereum', state: 'synced', lastSync: now, account: address },
    {
      chain: 'base',
      state: 'delayed',
      lastSync: now - 2 * MIN - 8_000,
      account: address,
      note: 'RPC timeout on the last two reads. Base prices are held at the last good value.',
    },
  ];

  return {
    prices,
    positions,
    balances,
    alerts,
    auditLog: [...raised, ...seedAudit(now)].sort((a, b) => b.timestamp - a.timestamp),
    startOfDayEquity,
    connectors,
  };
}
