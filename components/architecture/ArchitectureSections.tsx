'use client';

import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import Link from 'next/link';
import { useRef } from 'react';
import { Magnetic } from '@/components/motion/Magnetic';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { IconCheck } from '@/components/ui/Icons';
import { MaskLines, Reveal, Stagger, StaggerItem } from '@/components/site/Reveal';
import { CHAIN_ORDER, CHAINS } from '@/lib/chains';
import { LayerDiagram } from './LayerDiagram';

function Heading({ title, body }: { title: string; body: string }) {
  return (
    <div className="max-w-2xl">
      <h2 className="display text-[40px] text-ink sm:text-[56px]">
        <MaskLines lines={[title]} onView />
      </h2>
      <p className="mt-6 text-[17px] leading-[1.65] text-muted">{body}</p>
    </div>
  );
}

export function ArchitectureHero() {
  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-20 pt-14 sm:px-8 lg:pb-28 lg:pt-20">
      <div className="grid gap-14 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <h1 className="display text-[52px] text-ink sm:text-[88px]">
            <MaskLines
              by="word"
              lines={['One agent.', 'One book.', 'Connectors', 'at the edge.']}
              lineClassName={(i) => (i >= 2 ? 'text-primary' : undefined)}
            />
          </h1>
          <p className="mt-8 max-w-xl text-[18px] leading-[1.65] text-muted">
            Atrium separates what is universal about risk from what is specific to each chain. The core agent never sees an RPC
            call. A connector never makes a decision.
          </p>
        </div>
        <Reveal variant="scaleIn" delay={0.2}>
          <LayerDiagram />
        </Reveal>
      </div>
    </section>
  );
}

const CORE_PARTS = [
  { name: 'Risk engine', body: 'Computes equity, leverage, liquidation distance, funding cost and concentration from the normalized book.' },
  { name: 'Rule enforcement', body: 'Measures every update against your hard limits and rejects any suggestion that would breach another rule.' },
  { name: 'Suggestions', body: 'Drafts one specific action per position, with reasoning, inputs and projected impact.' },
  { name: 'Approval gate', body: 'Holds every action until you approve it. There is no auto-execute mode.' },
  { name: 'Audit log', body: 'Writes each observation, decision and fill with the inputs that produced it.' },
  { name: 'Kill switch', body: 'Halts execution at the core, so it applies to every connector at once.' },
];

export function CoreSection() {
  return (
    <section className="border-t-2 border-ink bg-surface">
      <div className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-24">
        <Reveal>
          <Heading
            title="The core agent"
            body="Everything that decides lives here, and none of it knows which chain a position came from. A 7.8x ETH perp is judged the same way whether it sits on Hyperliquid today or another venue next year."
          />
        </Reveal>
        <Stagger as="dl" step={0.06} className="grid gap-[2px] overflow-hidden rounded-[14px] border-2 border-ink bg-ink sm:grid-cols-2">
          {CORE_PARTS.map((p) => (
            <StaggerItem key={p.name} variant="fade" className="bg-surface p-5">
              <dt className="text-[16px] font-semibold text-ink">{p.name}</dt>
              <dd className="mt-1.5 text-[13.5px] leading-[1.6] text-muted">{p.body}</dd>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}

const SCHEMA = `interface Position {
  chain: 'hyperliquid' | 'solana' | 'ethereum' | 'base'
  venue: string            // "Hyperliquid", "Wallet"
  symbol: string           // "ETH-PERP", "SOL"
  kind: 'perp' | 'spot'
  side: 'long' | 'short'
  size: number             // base units
  entryPrice: number
  markPrice: number
  margin: number           // isolated margin, 0 for spot
  liqPrice: number | null
  fundingRate: number | null  // hourly, + means longs pay
}`;

export function DataLayerSection() {
  return (
    <section className="border-t-2 border-ink bg-bg">
      <div className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-24">
        <Reveal>
          <Heading
            title="The unified data layer"
            body="Connectors write into one schema. Perps, spot balances and idle collateral become rows in the same book, so equity, exposure and concentration are computed once, over everything."
          />
          <p className="mt-5 max-w-xl text-[14px] leading-6 text-faint">
            Spot holdings are netted against perp shorts on the same asset when position size is measured, so a hedged balance
            is not counted as full price risk.
          </p>
        </Reveal>
        <Reveal delay={0.08} variant="scaleIn">
          <pre className="overflow-x-auto rounded-[14px] bg-ink p-5 font-mono text-[12.5px] leading-[1.7] text-white/80 sm:p-6">
            <code>{SCHEMA}</code>
          </pre>
        </Reveal>
      </div>
    </section>
  );
}

const MATRIX: { label: string; values: Record<string, string | boolean> }[] = [
  { label: 'Perp positions and margin', values: { hyperliquid: true, solana: false, ethereum: false, base: false } },
  { label: 'Hourly funding', values: { hyperliquid: true, solana: false, ethereum: false, base: false } },
  { label: 'Spot balances', values: { hyperliquid: true, solana: true, ethereum: true, base: true } },
  { label: 'Execution', values: { hyperliquid: 'Scoped API wallet', solana: 'Read only', ethereum: 'Read only', base: 'Read only' } },
  { label: 'Feed', values: { hyperliquid: 'WebSocket', solana: 'RPC', ethereum: 'RPC', base: 'RPC' } },
];

export function ConnectorsSection() {
  return (
    <section className="border-t-2 border-ink bg-surface">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
        <Reveal>
          <Heading
            title="Connectors"
            body="Each connector owns everything chain-specific: reading accounts, pricing assets, and for venues that allow it, building and signing orders. Hyperliquid is the deepest. The others report balances today."
          />
        </Reveal>
        <Reveal delay={0.08} className="mt-12 overflow-x-auto rounded-[14px] border-2 border-ink bg-surface">
          <table className="w-full min-w-[680px] text-left text-[13.5px]">
            <caption className="sr-only">Connector capabilities</caption>
            <thead>
              <tr className="text-[12.5px] text-faint">
                <th scope="col" className="px-5 py-4 font-normal sm:px-6">
                  Capability
                </th>
                {CHAIN_ORDER.map((c) => (
                  <th key={c} scope="col" className="px-4 py-4 font-normal">
                    <span className="flex items-center gap-2 text-ink">
                      <span className="size-2 rounded-[2px]" style={{ backgroundColor: CHAINS[c].color }} />
                      {CHAINS[c].name}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {MATRIX.map((row) => (
                <tr key={row.label} className="border-t border-line">
                  <th scope="row" className="px-5 py-3.5 font-normal text-muted sm:px-6">
                    {row.label}
                  </th>
                  {CHAIN_ORDER.map((c) => {
                    const v = row.values[c];
                    return (
                      <td key={c} className="px-4 py-3.5">
                        {v === true ? (
                          <IconCheck size={16} className="text-primary" aria-label="Supported" />
                        ) : v === false ? (
                          <span className="text-faint" aria-label="Not applicable">
                            —
                          </span>
                        ) : (
                          <span className={v === 'Read only' ? 'text-faint' : 'text-ink'}>{v}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      </div>
    </section>
  );
}

const PATH = [
  { title: 'Suggestion drafted', body: 'The core proposes one action with its inputs and projected impact.' },
  { title: 'Rules re-checked', body: 'The projected book is tested against every rule before it reaches you.' },
  { title: 'You approve', body: 'Approval is explicit and per action. Dismissals are logged too.' },
  { title: 'Order built', body: 'The connector translates the action into a venue order at current mark.' },
  { title: 'Signed by a scoped key', body: 'On Hyperliquid, an approved API wallet signs. It can trade, never withdraw.' },
  { title: 'Fill recorded', body: 'Size, price, fee and order ID are written to the audit log.' },
];

export function ExecutionPath() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // Fills as the six steps travel up the viewport: empty when the grid's top reaches 85% of the
  // viewport height, full when its bottom passes 55%.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 55%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 34, restDelta: 0.001 });

  return (
    <section className="border-t-2 border-ink bg-bg">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
        <Reveal>
          <Heading
            title="The execution path"
            body="Six steps between a rule being crossed and an order filling. Only one of them is yours, and nothing proceeds without it."
          />
        </Reveal>
        <div ref={ref} className="mt-12">
          <div className="mb-3 h-[3px] overflow-hidden rounded-full bg-line" aria-hidden>
            <motion.div className="h-full origin-left bg-primary" style={{ scaleX: reduce ? 1 : progress }} />
          </div>
          <Stagger
            as="ol"
            step={0.07}
            className="grid gap-[2px] overflow-hidden rounded-[14px] border-2 border-ink bg-ink sm:grid-cols-2 lg:grid-cols-3"
          >
            {PATH.map((s, i) => (
              <StaggerItem as="li" variant="fade" key={s.title} className={i === 2 ? 'bg-primary p-5 sm:p-6' : 'bg-surface p-5 sm:p-6'}>
                <span
                  className={
                    i === 2
                      ? 'text-[44px] font-semibold leading-none tracking-[-0.05em] tabular-nums text-white'
                      : 'text-[44px] font-semibold leading-none tracking-[-0.05em] tabular-nums text-primary'
                  }
                >
                  {i + 1}
                </span>
                <h3 className="mt-4 text-[18px] font-semibold text-ink">{s.title}</h3>
                <p className={i === 2 ? 'mt-1.5 text-[14px] leading-[1.6] text-ink' : 'mt-1.5 text-[14px] leading-[1.6] text-muted'}>
                  {s.body}
                </p>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </div>
    </section>
  );
}

const GUARANTEES = [
  { title: 'The agent cannot withdraw', body: 'Trading keys are scoped at the venue. Moving funds out requires your own wallet.' },
  { title: 'Rules are checked twice', body: 'Once when a suggestion is drafted, and again against the live book before it executes.' },
  { title: 'The kill switch lives in the core', body: 'It does not depend on any connector being reachable, and it voids pending work immediately.' },
  { title: 'Every decision can be replayed', body: 'The audit log keeps the inputs behind each suggestion, not only the outcome.' },
];

export function Guarantees() {
  return (
    <section className="border-t-2 border-ink bg-primary">
      <div className="mx-auto grid max-w-[1240px] grid-cols-[minmax(0,1fr)] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:py-24">
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="display text-[40px] text-white sm:text-[56px]">
              <MaskLines lines={['What holds', 'regardless.']} onView />
            </h2>
            <p className="mt-6 text-[17px] font-medium leading-[1.65] text-ink">Properties of the system that do not depend on configuration.</p>
          </div>
          <Magnetic className="mt-8">
            <Link href="/app" className={buttonClasses('inverse', 'lg', 'uppercase tracking-[0.06em]')}>
              Access app
            </Link>
          </Magnetic>
        </Reveal>
        <Stagger className="grid gap-x-10 sm:grid-cols-2" step={0.09}>
          {GUARANTEES.map((g) => (
            <StaggerItem key={g.title} className="border-t-2 border-ink py-6">
              <h3 className="text-[19px] font-semibold text-ink">{g.title}</h3>
              <p className="mt-1.5 text-[15px] leading-[1.6] text-ink/80">{g.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
      </div>
    </section>
  );
}
