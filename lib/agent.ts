import { CHAINS } from './chains';
import { simulateAction } from './execution';
import {
  fmtFunding,
  fmtLeverage,
  fmtPct,
  fmtPrice,
  fmtSignedUsd,
  fmtSize,
  fmtUsd,
} from './format';
import {
  adverseFunding,
  computeTotals,
  fundingCostPerDay,
  hedgeRatio,
  leverageOf,
  liqDistance,
  liqPriceFor,
  mmrFor,
  notional,
  pnl,
  ruleExposure,
} from './risk';
import type {
  Alert,
  CashBalance,
  DetailRow,
  Position,
  RiskRule,
  RuleId,
  Severity,
  SuggestedAction,
} from './types';

interface ScanContext {
  positions: Position[];
  balances: CashBalance[];
  rules: RiskRule[];
  existing: Alert[];
  suppressed: Record<string, number>;
  now: number;
}

const roundUpTo5 = (f: number) => Math.min(0.95, Math.max(0.05, Math.ceil(f * 20) / 20));
const pctLabel = (f: number) => `${Math.round(f * 100)}%`;

function ruleVal(rules: RiskRule[], id: RuleId) {
  return rules.find((r) => r.id === id)?.value ?? 0;
}

function sharesOfEquity(p: Position, positions: Position[], equity: number) {
  return (ruleExposure(p, positions) / equity) * 100;
}

function leverageAfter(p: Position, f: number) {
  const size = p.size * (1 - f);
  const eq = p.margin + pnl(p) * (1 - f);
  return eq > 0 ? (size * p.markPrice) / eq : 99;
}

function liqDistanceAfter(p: Position, f: number) {
  const size = p.size * (1 - f);
  const liq = liqPriceFor(p.side, p.entryPrice, size, p.margin, mmrFor(p.asset));
  return { distance: (Math.abs(p.markPrice - liq) / p.markPrice) * 100, liq };
}

/** Smallest 5% step that satisfies the predicate, or null. */
function smallestFraction(pred: (f: number) => boolean): number | null {
  for (let i = 1; i <= 19; i++) {
    const f = i / 20;
    if (pred(f)) return f;
  }
  return null;
}

function directionWord(p: Position) {
  return p.side === 'long' ? 'Sell' : 'Buy back';
}

function fundingSentence(p: Position) {
  const a = adverseFunding(p);
  if (a == null) return null;
  const cost = fundingCostPerDay(p);
  if (a > 0) {
    return `Funding is ${fmtFunding(p.fundingRate ?? 0)}/h, so this ${p.side} pays about ${fmtUsd(cost, 0)} a day to stay open.`;
  }
  return `Funding is ${fmtFunding(p.fundingRate ?? 0)}/h, so this ${p.side} receives about ${fmtUsd(-cost, 0)} a day.`;
}

function baseInputs(p: Position, positions: Position[], equity: number): DetailRow[] {
  const rows: DetailRow[] = [
    { label: 'Mark', value: fmtPrice(p.markPrice) },
    { label: 'Entry', value: fmtPrice(p.entryPrice) },
  ];
  if (p.kind === 'perp') {
    rows.push(
      { label: 'Leverage', value: fmtLeverage(leverageOf(p)) },
      { label: 'Liq. price', value: p.liqPrice ? fmtPrice(p.liqPrice) : '—' },
      { label: 'Funding 1h', value: fmtFunding(p.fundingRate ?? 0) },
    );
  }
  rows.push({ label: 'Share of equity', value: fmtPct(sharesOfEquity(p, positions, equity), 1) });
  return rows;
}

function reduceAction(p: Position, f: number, verb = 'Reduce'): SuggestedAction {
  const isClose = f >= 0.9999;
  const qty = p.size * f;
  return {
    type: isClose ? 'close' : 'reduce',
    positionId: p.id,
    fraction: isClose ? 1 : f,
    label: isClose ? `Close ${p.symbol}` : `${verb} ${p.symbol} by ${pctLabel(f)}`,
    detail: `${directionWord(p)} ${fmtSize(qty, p.asset)} ${p.asset} at market on ${p.venue}`,
  };
}

function makeAlert(
  p: Position,
  ruleId: RuleId,
  severity: Severity,
  title: string,
  summary: string,
  reasoning: (string | null)[],
  action: SuggestedAction,
  inputs: DetailRow[],
  now: number,
): Alert {
  return {
    id: `al-${ruleId}-${p.id}-${now}`,
    status: 'pending',
    key: `${ruleId}:${p.id}`,
    severity,
    ruleId,
    positionId: p.id,
    chain: p.chain,
    title,
    summary,
    reasoning: reasoning.filter((r): r is string => Boolean(r)),
    action,
    inputs,
    createdAt: now,
  };
}

function hedgeContext(p: Position, positions: Position[], f: number): string | null {
  if (p.kind !== 'perp' || p.side !== 'short') return null;
  const spot = positions.find((q) => q.kind === 'spot' && q.asset === p.asset);
  if (!spot) return null;
  const now = hedgeRatio(spot, positions) * 100;
  const after = Math.min(100, ((notional(p) * (1 - f)) / notional(spot)) * 100);
  return `This short offsets ${fmtPct(now, 0)} of your ${fmtSize(spot.size, spot.asset)} ${spot.asset} spot on ${CHAINS[spot.chain].name}. After the change, ${fmtPct(after, 0)} stays hedged.`;
}

/** Evaluates the book and returns suggestions that are not already pending or recently decided. */
export function scanForAlerts(ctx: ScanContext): Alert[] {
  const { positions, balances, rules, existing, suppressed, now } = ctx;
  const { equity } = computeTotals(positions, balances);
  if (equity <= 0) return [];

  const maxLev = ruleVal(rules, 'max-leverage');
  const maxSize = ruleVal(rules, 'max-position-size');
  const fundLimit = ruleVal(rules, 'funding-threshold');
  const liqLimit = ruleVal(rules, 'liq-distance');

  const taken = new Set(existing.map((a) => a.positionId));
  const blocked = (key: string) => (suppressed[key] ?? 0) > now || existing.some((a) => a.key === key);
  const largest = [...positions].sort((a, b) => notional(b) - notional(a))[0];
  const out: Alert[] = [];

  for (const p of positions) {
    if (taken.has(p.id)) continue;
    const share = sharesOfEquity(p, positions, equity);
    const inputs = baseInputs(p, positions, equity);
    const fromEntry = ((p.markPrice - p.entryPrice) / p.entryPrice) * 100;
    const moveSentence = `Mark is ${fmtPct(Math.abs(fromEntry), 1)} ${fromEntry < 0 ? 'below' : 'above'} entry; unrealized PnL is ${fmtSignedUsd(pnl(p), 0)}.`;

    let alert: Alert | null = null;

    if (p.kind === 'perp') {
      const dist = liqDistance(p) ?? 100;
      const lev = leverageOf(p);
      const funding = (adverseFunding(p) ?? 0) * 100;

      if (dist < liqLimit && !blocked(`liq-distance:${p.id}`)) {
        const f = smallestFraction((x) => liqDistanceAfter(p, x).distance >= liqLimit * 1.5) ?? 1;
        const after = f < 1 ? liqDistanceAfter(p, f) : null;
        alert = makeAlert(
          p,
          'liq-distance',
          'critical',
          f < 1 ? `Reduce ${p.symbol} by ${pctLabel(f)}` : `Close ${p.symbol}`,
          `${p.symbol} is ${fmtPct(dist, 1)} from liquidation at ${fmtPrice(p.liqPrice ?? 0)}, inside your ${fmtPct(liqLimit, 1)} alert distance.`,
          [
            moveSentence,
            `At ${fmtLeverage(lev)} on isolated margin, a ${fmtPct(dist, 1)} move against the position liquidates it.`,
            fundingSentence(p),
            after
              ? `Reducing by ${pctLabel(f)} with margin left in place moves liquidation to ${fmtPrice(after.liq)}, ${fmtPct(after.distance, 1)} from mark.`
              : 'No partial reduction restores a safe distance at current margin, so the agent suggests closing.',
          ],
          reduceAction(p, f),
          inputs,
          now,
        );
      } else if (lev > maxLev && !blocked(`max-leverage:${p.id}`)) {
        const f = smallestFraction((x) => leverageAfter(p, x) <= maxLev * 0.8) ?? 1;
        alert = makeAlert(
          p,
          'max-leverage',
          'critical',
          f < 1 ? `Reduce ${p.symbol} by ${pctLabel(f)}` : `Close ${p.symbol}`,
          `${p.symbol} is at ${fmtLeverage(lev)}, above your ${fmtLeverage(maxLev)} per-position limit.`,
          [
            moveSentence,
            `Leverage has risen because losses have eaten into the ${fmtUsd(p.margin, 0)} of margin behind the position.`,
            fundingSentence(p),
            f < 1
              ? `Reducing by ${pctLabel(f)} brings leverage to ${fmtLeverage(leverageAfter(p, f))}, inside the limit with margin left in place.`
              : null,
          ],
          reduceAction(p, f),
          inputs,
          now,
        );
      } else if (share > maxSize && !blocked(`max-position-size:${p.id}`)) {
        const f = roundUpTo5(1 - (maxSize * 0.85) / share);
        const afterShare = share * (1 - f);
        const afterLiq = liqDistanceAfter(p, f);
        alert = makeAlert(
          p,
          'max-position-size',
          'critical',
          `Reduce ${p.symbol} by ${pctLabel(f)}`,
          `${p.symbol} is ${fmtPct(share, 1)} of equity, above your ${fmtPct(maxSize, 0)} position limit.`,
          [
            largest?.id === p.id
              ? `This is your largest single exposure at ${fmtUsd(notional(p), 0)} notional.`
              : `Notional is ${fmtUsd(notional(p), 0)} against ${fmtUsd(equity, 0)} of equity.`,
            moveSentence,
            fundingSentence(p),
            `Reducing by ${pctLabel(f)} brings it to ${fmtPct(afterShare, 1)} of equity. Margin stays allocated, so leverage falls to ${fmtLeverage(leverageAfter(p, f))} and liquidation moves to ${fmtPrice(afterLiq.liq)}.`,
          ],
          reduceAction(p, f),
          inputs,
          now,
        );
      } else if (funding > fundLimit && !blocked(`funding-threshold:${p.id}`)) {
        const small = share < 5;
        const f = small ? 1 : 0.5;
        const cost = fundingCostPerDay(p);
        alert = makeAlert(
          p,
          'funding-threshold',
          'warning',
          small ? `Close ${p.symbol}` : `Reduce ${p.symbol} by 50%`,
          `${p.symbol} ${p.side} is paying ${fmtFunding(Math.abs(p.fundingRate ?? 0))}/h in funding, above your ${fmtFunding(fundLimit / 100)}/h threshold.`,
          [
            `At current size this costs about ${fmtUsd(cost, 0)} a day, or ${fmtPct(funding * 24 * 365, 1)} a year on notional.`,
            hedgeContext(p, positions, f),
            moveSentence,
            small
              ? 'The position is under 5% of equity, so closing removes the cost without changing the shape of the book.'
              : `Halving the position halves the funding cost to about ${fmtUsd(cost / 2, 0)} a day while keeping the trade on.`,
          ],
          reduceAction(p, f),
          inputs,
          now,
        );
      } else if (funding > fundLimit * 0.8 && !blocked(`funding-threshold:${p.id}`)) {
        const f = 0.15;
        const cost = fundingCostPerDay(p);
        alert = makeAlert(
          p,
          'funding-threshold',
          'advisory',
          `Trim ${p.symbol} by 15%`,
          `Funding on ${p.symbol} is ${fmtFunding(p.fundingRate ?? 0)}/h, ${fmtPct((funding / fundLimit) * 100, 0)} of your ${fmtFunding(fundLimit / 100)}/h threshold.`,
          [
            `This ${p.side} pays about ${fmtUsd(cost, 0)} a day at current size.`,
            moveSentence,
            'No rule is breached. This is an early suggestion: dismissing it leaves the position unchanged, and the agent will raise it again if funding crosses the threshold.',
          ],
          reduceAction(p, f, 'Trim'),
          inputs,
          now,
        );
      }
    } else if (share > maxSize && !blocked(`max-position-size:${p.id}`)) {
      const excess = ruleExposure(p, positions) - (maxSize * 0.85 * equity) / 100;
      const hedgeSize = Math.ceil((excess / p.markPrice) * 10) / 10;
      const perp = positions.find((q) => q.kind === 'perp' && q.asset === p.asset);
      alert = makeAlert(
        p,
        'max-position-size',
        'critical',
        `Hedge ${p.asset} spot on Hyperliquid`,
        `Unhedged ${p.asset} on ${CHAINS[p.chain].name} is ${fmtPct(share, 1)} of equity, above your ${fmtPct(maxSize, 0)} position limit.`,
        [
          `You hold ${fmtSize(p.size, p.asset)} ${p.asset} worth ${fmtUsd(notional(p), 0)}; ${fmtPct(hedgeRatio(p, positions) * 100, 0)} is currently hedged.`,
          'A perp short offsets price exposure without moving the spot balance or the wallet it sits in.',
          perp?.fundingRate != null
            ? `${p.asset}-PERP funding is ${fmtFunding(perp.fundingRate)}/h, which a short would ${perp.fundingRate < 0 ? 'pay' : 'receive'}.`
            : null,
          `Shorting ${fmtSize(hedgeSize, p.asset)} ${p.asset} at 3x isolated brings unhedged exposure to ${fmtPct(maxSize * 0.85, 1)} of equity.`,
        ],
        {
          type: 'hedge',
          positionId: p.id,
          fraction: 0,
          hedgeSize,
          label: `Short ${fmtSize(hedgeSize, p.asset)} ${p.asset}-PERP`,
          detail: `Opens at 3x isolated on Hyperliquid with ${fmtUsd((hedgeSize * p.markPrice) / 3, 0)} margin`,
        },
        inputs,
        now,
      );
    }

    if (alert) {
      out.push(alert);
      taken.add(p.id);
    }
  }

  const rank: Record<Severity, number> = { critical: 0, warning: 1, advisory: 2 };
  return out.sort((a, b) => rank[a.severity] - rank[b.severity]);
}

export interface ImpactRow {
  label: string;
  from: string;
  to: string;
}

/** What changes if the trader approves. Computed against the live book. */
export function projectAction(
  positions: Position[],
  balances: CashBalance[],
  alert: Alert,
): ImpactRow[] {
  const before = positions.find((p) => p.id === alert.positionId);
  if (!before) return [];
  const sim = simulateAction(positions, balances, alert.action, Date.now());
  const t0 = computeTotals(positions, balances);
  const t1 = computeTotals(sim.positions, sim.balances);
  const after = sim.positions.find((p) => p.id === alert.positionId);
  const rows: ImpactRow[] = [];
  const share = (p: Position | undefined, list: Position[], eq: number) =>
    p ? fmtPct((ruleExposure(p, list) / eq) * 100, 1) : '0.0%';

  if (alert.action.type === 'hedge') {
    rows.push({
      label: `Unhedged ${before.asset} share`,
      from: share(before, positions, t0.equity),
      to: share(after, sim.positions, t1.equity),
    });
    rows.push({
      label: `${before.asset} spot hedged`,
      from: fmtPct(hedgeRatio(before, positions) * 100, 0),
      to: after ? fmtPct(hedgeRatio(after, sim.positions) * 100, 0) : '—',
    });
  } else {
    rows.push({
      label: 'Share of equity',
      from: share(before, positions, t0.equity),
      to: share(after, sim.positions, t1.equity),
    });
    if (before.kind === 'perp') {
      if (alert.ruleId === 'funding-threshold') {
        rows.push({
          label: 'Funding per day',
          from: fmtUsd(fundingCostPerDay(before), 0),
          to: after ? fmtUsd(fundingCostPerDay(after), 0) : '$0',
        });
        const spot = positions.find((q) => q.kind === 'spot' && q.asset === before.asset);
        if (spot && before.side === 'short') {
          const spotAfter = sim.positions.find((q) => q.id === spot.id);
          rows.push({
            label: `${spot.asset} spot hedged`,
            from: fmtPct(hedgeRatio(spot, positions) * 100, 0),
            to: spotAfter ? fmtPct(hedgeRatio(spotAfter, sim.positions) * 100, 0) : '—',
          });
        }
      } else {
        rows.push({
          label: 'Leverage',
          from: fmtLeverage(leverageOf(before)),
          to: after ? fmtLeverage(leverageOf(after)) : 'Closed',
        });
        rows.push({
          label: 'Liq. distance',
          from: fmtPct(liqDistance(before) ?? 0, 1),
          to: after ? fmtPct(liqDistance(after) ?? 0, 1) : 'Closed',
        });
      }
    }
  }
  rows.push({
    label: 'Portfolio leverage',
    from: fmtLeverage(t0.gross / t0.equity),
    to: fmtLeverage(t1.gross / t1.equity),
  });
  return rows;
}

export function describeFill(alert: Alert, fill: { side: string; qty: number; price: number; asset: string }) {
  const verb = fill.side === 'sell' ? 'Sold' : 'Bought';
  return `${verb} ${fmtSize(fill.qty, fill.asset)} ${fill.asset} at ${fmtPrice(fill.price)}`;
}
