import type {
  CashBalance,
  Chain,
  Position,
  PortfolioSnapshot,
  RiskRule,
  RuleEvaluation,
  RuleId,
  RuleStatus,
} from './types';

/** Maintenance margin ratio per asset, mirroring venue tiers loosely. */
export const MAINTENANCE: Record<string, number> = {
  BTC: 0.0125,
  ETH: 0.02,
  SOL: 0.025,
  HYPE: 0.1,
};

export const TAKER_FEE = 0.00035;

export function mmrFor(asset: string): number {
  return MAINTENANCE[asset] ?? 0.05;
}

/** Isolated-margin liquidation price. */
export function liqPriceFor(
  side: 'long' | 'short',
  entry: number,
  size: number,
  margin: number,
  mmr: number,
): number {
  if (size <= 0) return 0;
  if (side === 'long') {
    return Math.max(0, (entry * size - margin) / (size * (1 - mmr)));
  }
  return (entry * size + margin) / (size * (1 + mmr));
}

export const notional = (p: Position) => p.size * p.markPrice;

export const pnl = (p: Position) =>
  (p.markPrice - p.entryPrice) * p.size * (p.side === 'long' ? 1 : -1);

export const costBasis = (p: Position) => (p.kind === 'perp' ? p.margin : p.entryPrice * p.size);

export const pnlPct = (p: Position) => {
  const basis = costBasis(p);
  return basis > 0 ? (pnl(p) / basis) * 100 : 0;
};

/** Equity the position contributes to the account. */
export const positionEquity = (p: Position) => (p.kind === 'perp' ? p.margin + pnl(p) : notional(p));

export const leverageOf = (p: Position) => {
  if (p.kind === 'spot') return 1;
  const eq = positionEquity(p);
  return eq > 0 ? notional(p) / eq : 99;
};

/** Distance to liquidation as a percentage of mark. */
export const liqDistance = (p: Position): number | null => {
  if (p.liqPrice == null || p.kind === 'spot') return null;
  return (Math.abs(p.markPrice - p.liqPrice) / p.markPrice) * 100;
};

/** Hourly funding rate the position pays, as a fraction. Negative means it receives. */
export const adverseFunding = (p: Position): number | null => {
  if (p.fundingRate == null) return null;
  return p.side === 'long' ? p.fundingRate : -p.fundingRate;
};

/** USD paid per day in funding at current size. Negative means received. */
export const fundingCostPerDay = (p: Position): number => {
  const a = adverseFunding(p);
  if (a == null) return 0;
  return a * notional(p) * 24;
};

export const delta = (p: Position) => notional(p) * (p.side === 'long' ? 1 : -1);

/**
 * Exposure a position counts against the position size rule.
 * Spot holdings are netted against perp shorts on the same asset, because
 * a hedged spot balance does not carry its full price risk.
 */
export function ruleExposure(p: Position, positions: Position[]): number {
  if (p.kind === 'perp') return notional(p);
  const hedge = positions
    .filter((q) => q.kind === 'perp' && q.asset === p.asset && q.side === 'short')
    .reduce((s, q) => s + notional(q), 0);
  return Math.max(0, notional(p) - hedge);
}

export function hedgeRatio(spot: Position, positions: Position[]): number {
  const n = notional(spot);
  if (n <= 0) return 0;
  return Math.min(1, (n - ruleExposure(spot, positions)) / n);
}

export function computeTotals(positions: Position[], balances: CashBalance[]) {
  const cash = balances.reduce((s, b) => s + b.amount, 0);
  const equity = cash + positions.reduce((s, p) => s + positionEquity(p), 0);
  const upnl = positions.filter((p) => p.kind === 'perp').reduce((s, p) => s + pnl(p), 0);
  const gross = positions.reduce((s, p) => s + notional(p), 0);
  const net = positions.reduce((s, p) => s + delta(p), 0);
  const chainGross: Record<Chain, number> = { hyperliquid: 0, solana: 0, ethereum: 0, base: 0 };
  for (const p of positions) chainGross[p.chain] += notional(p);
  return { equity, upnl, gross, net, chainGross };
}

export function statusFor(utilization: number): RuleStatus {
  if (utilization > 1) return 'breached';
  if (utilization >= 0.8) return 'approaching';
  return 'within';
}

export function evaluateRules(
  positions: Position[],
  balances: CashBalance[],
  rules: RiskRule[],
  startOfDayEquity: number,
): Record<RuleId, RuleEvaluation> {
  const { equity, gross, chainGross } = computeTotals(positions, balances);
  const ruleValue = (id: RuleId) => rules.find((r) => r.id === id)?.value ?? 1;
  const out = {} as Record<RuleId, RuleEvaluation>;
  const perps = positions.filter((p) => p.kind === 'perp');

  // Max leverage per position
  {
    const limit = ruleValue('max-leverage');
    let worst: Position | undefined;
    for (const p of perps) if (!worst || leverageOf(p) > leverageOf(worst)) worst = p;
    const current = worst ? leverageOf(worst) : 0;
    out['max-leverage'] = {
      ruleId: 'max-leverage',
      current,
      limit,
      utilization: current / limit,
      status: statusFor(current / limit),
      subject: worst?.symbol ?? 'No perps',
      positionId: worst?.id,
    };
  }

  // Max daily loss
  {
    const limit = ruleValue('max-daily-loss');
    const current = Math.max(0, ((startOfDayEquity - equity) / startOfDayEquity) * 100);
    out['max-daily-loss'] = {
      ruleId: 'max-daily-loss',
      current,
      limit,
      utilization: current / limit,
      status: statusFor(current / limit),
      subject: 'Portfolio',
    };
  }

  // Max position size
  {
    const limit = ruleValue('max-position-size');
    let worst: Position | undefined;
    let worstShare = 0;
    for (const p of positions) {
      const share = (ruleExposure(p, positions) / equity) * 100;
      if (share > worstShare) {
        worstShare = share;
        worst = p;
      }
    }
    out['max-position-size'] = {
      ruleId: 'max-position-size',
      current: worstShare,
      limit,
      utilization: worstShare / limit,
      status: statusFor(worstShare / limit),
      subject: worst ? (worst.kind === 'spot' ? `${worst.asset} spot` : worst.symbol) : 'None',
      positionId: worst?.id,
    };
  }

  // Funding threshold (paid funding, %/h)
  {
    const limit = ruleValue('funding-threshold');
    let worst: Position | undefined;
    let worstRate = 0;
    for (const p of perps) {
      const a = (adverseFunding(p) ?? 0) * 100;
      if (a > worstRate) {
        worstRate = a;
        worst = p;
      }
    }
    out['funding-threshold'] = {
      ruleId: 'funding-threshold',
      current: worstRate,
      limit,
      utilization: worstRate / limit,
      status: statusFor(worstRate / limit),
      subject: worst?.symbol ?? 'No funding paid',
      positionId: worst?.id,
    };
  }

  // Liquidation distance (min rule)
  {
    const limit = ruleValue('liq-distance');
    let worst: Position | undefined;
    let worstDist = Infinity;
    for (const p of perps) {
      const d = liqDistance(p);
      if (d != null && d < worstDist) {
        worstDist = d;
        worst = p;
      }
    }
    const current = Number.isFinite(worstDist) ? worstDist : 100;
    const utilization = current > 0 ? limit / current : 9;
    out['liq-distance'] = {
      ruleId: 'liq-distance',
      current,
      limit,
      utilization,
      status: statusFor(utilization),
      subject: worst?.symbol ?? 'No perps',
      positionId: worst?.id,
    };
  }

  // Chain concentration (share of gross exposure)
  {
    const limit = ruleValue('chain-concentration');
    let worstChain: Chain = 'hyperliquid';
    for (const c of Object.keys(chainGross) as Chain[]) {
      if (chainGross[c] > chainGross[worstChain]) worstChain = c;
    }
    const current = gross > 0 ? (chainGross[worstChain] / gross) * 100 : 0;
    out['chain-concentration'] = {
      ruleId: 'chain-concentration',
      current,
      limit,
      utilization: current / limit,
      status: statusFor(current / limit),
      subject: worstChain,
    };
  }

  return out;
}

const RULE_WEIGHTS: Record<RuleId, number> = {
  'max-leverage': 1.2,
  'max-daily-loss': 1.4,
  'max-position-size': 1,
  'funding-threshold': 0.7,
  'liq-distance': 1.4,
  'chain-concentration': 0.6,
};

/** 0–100. Weighted utilization across rules, with breaches capped so one rule cannot dominate. */
export function riskScore(evals: Record<RuleId, RuleEvaluation>): number {
  let sum = 0;
  let weights = 0;
  for (const id of Object.keys(evals) as RuleId[]) {
    const w = RULE_WEIGHTS[id];
    sum += Math.min(evals[id].utilization, 1.3) * w;
    weights += w;
  }
  return Math.round(Math.min(100, (sum / weights / 1.3) * 100));
}

export function riskLabel(score: number): { label: string; tone: 'success' | 'caution' | 'danger' } {
  if (score >= 70) return { label: 'High', tone: 'danger' };
  if (score >= 40) return { label: 'Elevated', tone: 'caution' };
  return { label: 'Low', tone: 'success' };
}

export function computePortfolio(
  positions: Position[],
  balances: CashBalance[],
  rules: RiskRule[],
  startOfDayEquity: number,
): { portfolio: PortfolioSnapshot; evaluations: Record<RuleId, RuleEvaluation> } {
  const t = computeTotals(positions, balances);
  const evaluations = evaluateRules(positions, balances, rules, startOfDayEquity);
  const chainExposure: Record<Chain, number> = { hyperliquid: 0, solana: 0, ethereum: 0, base: 0 };
  for (const c of Object.keys(chainExposure) as Chain[]) {
    chainExposure[c] = t.gross > 0 ? (t.chainGross[c] / t.gross) * 100 : 0;
  }
  const dailyPnl = t.equity - startOfDayEquity;
  return {
    evaluations,
    portfolio: {
      totalEquity: t.equity,
      unrealizedPnl: t.upnl,
      portfolioLeverage: t.equity > 0 ? t.gross / t.equity : 0,
      dailyLossPercent: Math.max(0, (-dailyPnl / startOfDayEquity) * 100),
      dailyLossLimit: rules.find((r) => r.id === 'max-daily-loss')?.value ?? 3,
      dailyPnl,
      startOfDayEquity,
      grossExposure: t.gross,
      netExposure: t.net,
      chainExposure,
      riskScore: riskScore(evaluations),
    },
  };
}

export interface PositionCheck {
  status: RuleStatus;
  reasons: string[];
  leverageUtil: number;
  sizeUtil: number;
  liqUtil: number;
  fundingUtil: number;
}

/** Per-position rule utilization for table indicators. */
export function checkPosition(
  p: Position,
  positions: Position[],
  rules: RiskRule[],
  equity: number,
): PositionCheck {
  const val = (id: RuleId) => rules.find((r) => r.id === id)?.value ?? 1;
  const leverageUtil = p.kind === 'perp' ? leverageOf(p) / val('max-leverage') : 0;
  const sizeUtil = equity > 0 ? (ruleExposure(p, positions) / equity) * 100 / val('max-position-size') : 0;
  const d = liqDistance(p);
  const liqUtil = d != null && d > 0 ? val('liq-distance') / d : 0;
  const fundingUtil = Math.max(0, (adverseFunding(p) ?? 0) * 100) / val('funding-threshold');
  const pairs: [number, string][] = [
    [leverageUtil, 'Leverage'],
    [sizeUtil, 'Position size'],
    [liqUtil, 'Liquidation distance'],
    [fundingUtil, 'Funding'],
  ];
  const worst = Math.max(...pairs.map(([u]) => u));
  const reasons = pairs.filter(([u]) => u >= 0.8).map(([, r]) => r);
  return { status: statusFor(worst), reasons, leverageUtil, sizeUtil, liqUtil, fundingUtil };
}

export function ruleDisplay(value: number, unit: string, decimals: number): string {
  if (unit === 'x') return `${value.toFixed(decimals)}x`;
  if (unit === '%/h') return `${value.toFixed(decimals)}%/h`;
  return `${value.toFixed(decimals)}%`;
}
