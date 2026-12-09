'use client';

import { motion } from 'framer-motion';
import { CHAIN_ORDER, CHAINS } from '@/lib/chains';
import { cn } from '@/lib/cn';
import { ease } from '@/lib/motion';

const CORE = ['Risk engine', 'Rule enforcement', 'Suggestions', 'Approval gate', 'Audit log', 'Kill switch'];
const DATA = ['Positions', 'Prices and funding', 'Balances and margin', 'Event stream'];
const CONNECTOR_DETAIL: Record<string, string> = {
  hyperliquid: 'Perps, margin, hourly funding, order execution',
  solana: 'SPL balances and token accounts',
  ethereum: 'ERC-20 balances',
  base: 'ERC-20 balances',
};

function VLine({ delay = 0 }: { delay?: number }) {
  return (
    <div className="flex justify-center" aria-hidden>
      <motion.span
        className="block h-8 w-[2px] origin-top bg-ink"
        initial={{ scaleY: 0 }}
        whileInView={{ scaleY: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, delay, ease }}
      />
    </div>
  );
}

function Tier({
  title,
  caption,
  items,
  emphasis,
  compact,
}: {
  title: string;
  caption: string;
  items: string[];
  emphasis?: boolean;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'rounded-xl border-2 px-4 py-4 sm:px-5',
        emphasis ? 'border-primary bg-primary' : 'border-ink/15 bg-surface',
      )}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-[16px] font-semibold text-ink">{title}</p>
        <p className={cn('text-[12px] font-medium', emphasis ? 'text-ink' : 'text-faint')}>{caption}</p>
      </div>
      {!compact && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {items.map((i) => (
            <li
              key={i}
              className={cn(
                'rounded-md border px-2 py-1 text-[12px] font-medium',
                emphasis ? 'border-ink/20 bg-white/25 text-ink' : 'border-line bg-bg text-muted',
              )}
            >
              {i}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Core agent → unified data layer → chain connectors. */
export function LayerDiagram({ compact = false }: { compact?: boolean }) {
  return (
    <figure aria-label="Atrium architecture: the core agent reads a unified data layer fed by four chain connectors">
      <Tier title="Core agent" caption="Chain-agnostic" items={CORE} emphasis compact={compact} />
      <VLine />
      <Tier title="Unified data layer" caption="One normalized book" items={DATA} compact={compact} />
      <div className="relative" aria-hidden>
        <VLine delay={0.1} />
      </div>
      <div className="relative">
        <motion.span
          aria-hidden
          className="absolute left-[12.5%] right-[12.5%] top-0 hidden h-[2px] origin-center bg-ink sm:block"
          initial={{ scaleX: 0 }}
          whileInView={{ scaleX: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2, ease }}
        />
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
          {CHAIN_ORDER.map((c) => {
            const primary = c === 'hyperliquid';
            return (
              <li key={c} className="flex flex-col">
                <span className="mx-auto hidden h-5 w-[2px] bg-ink sm:block" aria-hidden />
                <div
                  className={cn(
                    'flex-1 rounded-xl bg-surface px-3.5 py-3',
                    primary ? 'border-2 border-ink' : 'border border-ink/15',
                  )}
                >
                  <p className="flex items-center gap-2 text-[13.5px] text-ink">
                    <span className="size-2 rounded-[2px]" style={{ backgroundColor: CHAINS[c].color }} />
                    {CHAINS[c].name}
                  </p>
                  <p className={cn('mt-1 text-[12px]', primary ? 'text-primary-strong' : 'text-faint')}>
                    {primary ? 'Primary connector' : 'Connector'}
                  </p>
                  {!compact && <p className="mt-2 text-[12px] leading-[1.45] text-muted">{CONNECTOR_DETAIL[c]}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </figure>
  );
}
