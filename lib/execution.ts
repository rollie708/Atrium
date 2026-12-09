import { liqPriceFor, mmrFor, pnl, TAKER_FEE } from './risk';
import type { CashBalance, Chain, Position, SuggestedAction } from './types';

export interface Fill {
  side: 'buy' | 'sell';
  qty: number;
  price: number;
  fee: number;
  realized: number;
  orderId: string;
  venue: string;
  chain: Chain;
  asset: string;
}

export interface SimulationResult {
  positions: Position[];
  balances: CashBalance[];
  fill: Fill | null;
}

const SLIPPAGE = 0.0002;

function creditCash(balances: CashBalance[], chain: Chain, amount: number): CashBalance[] {
  const idx = balances.findIndex((b) => b.chain === chain);
  if (idx === -1) return [...balances, { chain, asset: 'USDC', amount }];
  return balances.map((b, i) => (i === idx ? { ...b, amount: b.amount + amount } : b));
}

function orderId(seed: number): string {
  return `0x${Math.floor(seed * 7919 + 104_729).toString(16).padStart(8, '0')}${Math.floor(Math.random() * 0xffff)
    .toString(16)
    .padStart(4, '0')}`;
}

/**
 * Applies a suggested action to a book and returns the new book.
 * Used both to project impact before approval and to execute after approval,
 * so what the trader sees is what the agent does.
 */
export function simulateAction(
  positions: Position[],
  balances: CashBalance[],
  action: SuggestedAction,
  now: number,
): SimulationResult {
  const target = positions.find((p) => p.id === action.positionId);
  if (!target) return { positions, balances, fill: null };

  if (action.type === 'hedge') {
    const qty = action.hedgeSize ?? 0;
    if (qty <= 0) return { positions, balances, fill: null };
    const price = target.markPrice * (1 - SLIPPAGE);
    const fee = qty * price * TAKER_FEE;
    const margin = (qty * price) / 3;
    const existing = positions.find(
      (p) => p.kind === 'perp' && p.chain === 'hyperliquid' && p.asset === target.asset && p.side === 'short',
    );
    let next: Position[];
    if (existing) {
      const size = existing.size + qty;
      const entry = (existing.entryPrice * existing.size + price * qty) / size;
      const m = existing.margin + margin;
      next = positions.map((p) =>
        p.id === existing.id
          ? { ...p, size, entryPrice: entry, margin: m, liqPrice: liqPriceFor('short', entry, size, m, mmrFor(p.asset)) }
          : p,
      );
    } else {
      const hedge: Position = {
        id: `p-${target.asset.toLowerCase()}-hedge-${now}`,
        chain: 'hyperliquid',
        venue: 'Hyperliquid',
        asset: target.asset,
        symbol: `${target.asset}-PERP`,
        kind: 'perp',
        side: 'short',
        size: qty,
        entryPrice: price,
        markPrice: target.markPrice,
        margin,
        liqPrice: liqPriceFor('short', price, qty, margin, mmrFor(target.asset)),
        fundingRate: 0.00006,
        openedAt: now,
      };
      next = [...positions, hedge];
    }
    return {
      positions: next,
      balances: creditCash(balances, 'hyperliquid', -margin - fee),
      fill: {
        side: 'sell',
        qty,
        price,
        fee,
        realized: 0,
        orderId: orderId(now),
        venue: 'Hyperliquid',
        chain: 'hyperliquid',
        asset: target.asset,
      },
    };
  }

  const f = action.type === 'close' ? 1 : Math.min(1, Math.max(0, action.fraction));
  const qty = target.size * f;
  const closingSide: 'buy' | 'sell' = target.side === 'long' ? 'sell' : 'buy';
  const price = target.markPrice * (closingSide === 'sell' ? 1 - SLIPPAGE : 1 + SLIPPAGE);
  const fee = qty * price * TAKER_FEE;
  const filledAt = { ...target, markPrice: price };
  const realized = pnl(filledAt) * f;

  let cashDelta: number;
  let next: Position[];
  if (target.kind === 'perp') {
    if (f >= 0.9999) {
      cashDelta = target.margin + realized - fee;
      next = positions.filter((p) => p.id !== target.id);
    } else {
      // Margin stays allocated to the smaller position, which lowers leverage
      // and moves the liquidation price away from mark.
      cashDelta = realized - fee;
      const size = target.size - qty;
      next = positions.map((p) =>
        p.id === target.id
          ? { ...p, size, liqPrice: liqPriceFor(p.side, p.entryPrice, size, p.margin, mmrFor(p.asset)) }
          : p,
      );
    }
  } else {
    cashDelta = qty * price - fee;
    next =
      f >= 0.9999
        ? positions.filter((p) => p.id !== target.id)
        : positions.map((p) => (p.id === target.id ? { ...p, size: p.size - qty } : p));
  }

  return {
    positions: next,
    balances: creditCash(balances, target.chain, cashDelta),
    fill: {
      side: closingSide,
      qty,
      price,
      fee,
      realized,
      orderId: orderId(now),
      venue: target.venue,
      chain: target.chain,
      asset: target.asset,
    },
  };
}
