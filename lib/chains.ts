import type { Chain } from './types';

export interface ChainMeta {
  id: Chain;
  name: string;
  short: string;
  /** CSS colour (a theme variable, so it adapts to the light site and the dark app) */
  color: string;
  role: string;
}

export const CHAINS: Record<Chain, ChainMeta> = {
  hyperliquid: {
    id: 'hyperliquid',
    name: 'Hyperliquid',
    short: 'HL',
    color: 'var(--color-chain-hyperliquid)',
    role: 'Primary connector',
  },
  solana: {
    id: 'solana',
    name: 'Solana',
    short: 'SOL',
    color: 'var(--color-chain-solana)',
    role: 'Spot balances and swap routing',
  },
  ethereum: {
    id: 'ethereum',
    name: 'Ethereum',
    short: 'ETH',
    color: 'var(--color-chain-ethereum)',
    role: 'ERC-20 balances and DEX routing',
  },
  base: {
    id: 'base',
    name: 'Base',
    short: 'BASE',
    color: 'var(--color-chain-base)',
    role: 'ERC-20 balances and DEX routing',
  },
};

export const CHAIN_ORDER: Chain[] = ['hyperliquid', 'solana', 'ethereum', 'base'];
