'use client';

import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Variants,
} from 'framer-motion';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { LayerDiagram } from '@/components/architecture/LayerDiagram';
import { AlertCardView } from '@/components/dashboard/AlertCard';
import { Meter, RiskIndicator } from '@/components/shared/RiskIndicator';
import { Magnetic } from '@/components/motion/Magnetic';
import { MaskLines, Reveal, Stagger, StaggerItem } from '@/components/site/Reveal';
import { AnimatedNumber } from '@/components/ui/AnimatedNumber';
import { buttonClasses } from '@/components/ui/buttonStyles';
import { LogoMark } from '@/components/ui/Logo';
import { cn } from '@/lib/cn';
import { ease, easeReveal, expand, springHover, springLayout, staggerContainer, VIEWPORT } from '@/lib/motion';
import { statusFor } from '@/lib/risk';
import type { AlertStatus } from '@/lib/types';
import { CompareSlider } from './CompareSlider';
import { HeroPanel } from './HeroPanel';

/** Left edge that lines up with the 1240px content column, for sections that bleed right. */
const GUTTER = 'pl-5 sm:pl-8 xl:pl-[max(2rem,calc((100vw-1240px)/2+2rem))]';
const WRAP = 'mx-auto max-w-[1240px] px-5 sm:px-8';
const CTA = 'uppercase tracking-[0.06em]';

function Heading({
  lines,
  accentLast = false,
  className,
  inverse = false,
}: {
  lines: string[];
  accentLast?: boolean;
  className?: string;
  inverse?: boolean;
}) {
  return (
    <h2 className={cn('display text-[44px] sm:text-[64px] lg:text-[80px]', inverse ? 'text-white' : 'text-ink', className)}>
      <MaskLines lines={lines} onView lineClassName={(i) => (accentLast && i === lines.length - 1 ? 'text-primary' : undefined)} />
    </h2>
  );
}

/* ---------------------------------------------------------------- Hero */

export function Hero() {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  // 0 while the hero fills the viewport, 1 once it has scrolled fully out of view.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  // The headline drifts up faster than the page and the mark sinks slower, which separates the two planes.
  const headlineY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -60]);
  const markY = useTransform(scrollYProgress, [0, 1], [0, 180]);

  return (
    <section ref={ref} className="grid border-b-2 border-ink lg:min-h-[calc(100dvh-80px)] lg:grid-cols-[1.55fr_1fr]">
      <div className={cn('flex flex-col justify-between pb-14 pr-5 pt-14 sm:pr-10 lg:pb-16 lg:pt-20', GUTTER)}>
        <motion.div style={reduce ? undefined : { y: headlineY }}>
          <motion.p
            className="flex items-center gap-3 text-[14px] font-semibold text-ink"
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, ease }}
          >
            <motion.span
              className="h-[2px] w-10 origin-left bg-primary"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 0.9, delay: 0.1, ease }}
              aria-hidden
            />
            AI trading desk for Hyperliquid, Solana, Ethereum and Base
          </motion.p>
          <h1 className="display mt-8 text-[clamp(44px,11vw,84px)] text-ink lg:text-[clamp(60px,7.3vw,118px)]">
            <MaskLines
              by="word"
              lines={['One book.', 'Every chain.', 'Your rules.']}
              delay={0.15}
              lineClassName={(i) => (i === 2 ? 'text-primary' : undefined)}
            />
          </h1>
        </motion.div>
        <motion.div
          className="mt-12 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between"
          style={reduce ? undefined : { y: copyY }}
        >
          <motion.p
            className="max-w-[30rem] text-[18px] leading-[1.6] text-muted"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease }}
          >
            Atrium joins your wallets and venue accounts into one book, holds it to the risk rules you set, and proposes
            changes that execute only when you approve them.
          </motion.p>
          <motion.div
            className="flex shrink-0 flex-wrap items-center gap-6"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.82, ease }}
          >
            <Magnetic>
              <Link href="/app" className={buttonClasses('primary', 'xl', CTA)}>
                Access app
              </Link>
            </Magnetic>
            <Link href="/#how" className="link-draw tap relative pb-1 text-[15px] font-semibold text-ink">
              How it works
            </Link>
          </motion.div>
        </motion.div>
      </div>
      <HeroPanel markY={reduce ? undefined : markY} />
    </section>
  );
}

/* ------------------------------------------------------------- Marquee */

const WORDS = ['Hyperliquid', 'Solana', 'Ethereum', 'Base', 'One book'];

export function Marquee() {
  const run = (hidden: boolean) =>
    WORDS.map((w) => (
      <span key={`${w}-${hidden}`} aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-10 sm:gap-14">
        <span className="display text-[44px] text-white sm:text-[76px]">{w}</span>
        <span className="size-3 shrink-0 bg-primary sm:size-4" />
      </span>
    ));
  return (
    <div className="overflow-hidden bg-ink py-7 sm:py-9" aria-label="Chains in one book: Hyperliquid, Solana, Ethereum and Base">
      <div className="flex w-max animate-marquee-fast items-center gap-10 pr-10 motion-reduce:animate-none sm:gap-14 sm:pr-14">
        {run(false)}
        {run(true)}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- Statement */

export function Statement() {
  return (
    <section className="relative overflow-hidden bg-primary">
      <div className={cn(WRAP, 'relative z-10 py-24 sm:py-32')}>
        <h2 className="display max-w-[15ch] text-[48px] text-white sm:text-[84px] xl:text-[112px]">
          <MaskLines lines={['Nothing executes', 'without your', 'approval.']} onView />
        </h2>
        <Stagger delay={0.25} step={0.12} className="mt-14 grid gap-8 sm:grid-cols-2 lg:ml-[38%] lg:mt-20">
          <StaggerItem>
            <p className="border-t-2 border-ink pt-5 text-[18px] font-medium leading-[1.55] text-ink">
              Every suggestion names the rule it answers, the inputs it used, and what changes if you approve.
            </p>
          </StaggerItem>
          <StaggerItem>
            <p className="border-t-2 border-ink pt-5 text-[18px] font-medium leading-[1.55] text-ink">
              Approve and it executes. Dismiss and it is logged. Press the kill switch and everything stops.
            </p>
          </StaggerItem>
        </Stagger>
      </div>
      <div className="pointer-events-none absolute -bottom-28 -right-16 hidden opacity-[0.16] lg:block" aria-hidden>
        <LogoMark size={520} className="text-ink" />
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Facts */

function CountUp({ to }: { to: number }) {
  const [value, setValue] = useState(0);
  return (
    <motion.span className="inline-block" viewport={VIEWPORT} onViewportEnter={() => setValue(to)}>
      <AnimatedNumber value={value} format={(v) => String(Math.round(v))} flash={false} />
    </motion.span>
  );
}

const FACTS = [
  { n: 4, label: 'Chains in one book', note: 'Hyperliquid first, with Solana, Ethereum and Base.' },
  { n: 6, label: 'Hard rules', note: 'Checked against the whole book on every update.' },
  { n: 0, label: 'Actions without approval', note: 'Every order waits for an explicit yes.' },
  { n: 1, label: 'Kill switch', note: 'Halts execution on every connector at once.' },
];

export function Facts() {
  return (
    <section className="bg-surface">
      <Stagger className={cn(WRAP, 'grid grid-cols-2 gap-x-6 gap-y-14 py-20 sm:py-28 lg:grid-cols-4')} step={0.1}>
        {FACTS.map((f) => (
          <StaggerItem key={f.label} variant="scaleIn" className="origin-bottom-left border-t-[3px] border-primary pt-6">
            <p className="text-[88px] font-semibold leading-[0.85] tracking-[-0.06em] text-primary sm:text-[132px]">
              <CountUp to={f.n} />
            </p>
            <p className="mt-6 text-[17px] font-semibold text-ink">{f.label}</p>
            <p className="mt-1.5 max-w-[22ch] text-[14.5px] leading-[1.5] text-muted">{f.note}</p>
          </StaggerItem>
        ))}
      </Stagger>
    </section>
  );
}

/* ------------------------------------------------------------- Compare */

export function Compare() {
  return (
    <section className="border-t-2 border-ink bg-bg">
      <div className={cn(WRAP, 'py-24 sm:py-32')}>
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <Heading lines={['Four tabs.', 'One book.']} accentLast />
          <Reveal delay={0.15}>
            <p className="max-w-md text-[18px] leading-[1.6] text-muted lg:ml-auto">
              Drag across. On the left, the view most multi-venue traders work from. On the right, the one Atrium keeps for
              you.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.1} variant="scaleIn" className="mt-14">
          <CompareSlider />
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- Capabilities */

const CAPABILITIES = [
  { title: 'One unified book', body: 'Perps, spot and idle collateral across four chains, normalized into a single set of numbers.' },
  { title: 'Hard risk rules', body: 'Leverage, position size, daily loss, funding, liquidation distance and concentration.' },
  { title: 'Reasoned suggestions', body: 'Reduce, hedge or close, each with its inputs and projected impact on the book.' },
  { title: 'Approval first', body: 'Nothing reaches a venue until you approve it. Dismissals are recorded too.' },
  { title: 'Complete audit log', body: 'Every observation, decision and fill, with timestamps and order IDs, ready to export.' },
  { title: 'Global kill switch', body: 'One press halts execution on every connector and voids anything pending.' },
];

/*
 * Each row slides in with the list's stagger. Hover lives on an inner element, which runs its
 * own rest/hover states for the teal sweep and the title, so it never cuts the row out of the stagger.
 */
const capRow: Variants = {
  hidden: { opacity: 0, x: -48 },
  show: { opacity: 1, x: 0, transition: { duration: 0.8, ease } },
};
const capSweep: Variants = {
  rest: { scaleX: 0, transition: { duration: 0.45, ease } },
  hover: { scaleX: 1, transition: { duration: 0.55, ease } },
};
const capTitle: Variants = {
  rest: { x: 0, transition: springHover },
  hover: { x: 14, transition: springHover },
};

export function Capabilities() {
  return (
    <section id="product" className="scroll-mt-20 bg-surface">
      <div className={cn(WRAP, 'py-24 sm:py-32')}>
        <Heading lines={['What the', 'desk does.']} />
        <motion.ul
          className="mt-16 border-b-2 border-ink"
          variants={staggerContainer(0.07)}
          initial="hidden"
          whileInView="show"
          viewport={VIEWPORT}
        >
          {CAPABILITIES.map((c) => (
            <motion.li key={c.title} variants={capRow} className="overflow-hidden border-t-2 border-ink">
              <motion.div className="group relative" initial="rest" animate="rest" whileHover="hover">
                <motion.span variants={capSweep} className="absolute inset-0 origin-left bg-primary" aria-hidden />
                <div className="relative grid gap-3 py-7 sm:py-9 md:grid-cols-[1.1fr_1fr] md:items-center md:gap-10">
                  <motion.h3 variants={capTitle} className="display text-[30px] text-ink sm:text-[44px]">
                    {c.title}
                  </motion.h3>
                  <p className="max-w-md text-[16px] leading-[1.6] text-muted transition-colors duration-300 group-hover:text-ink">
                    {c.body}
                  </p>
                </div>
              </motion.div>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- How it works */

const STEPS = [
  { title: 'Connect', body: 'MetaMask, Rabby, Trust, Coinbase or any WalletConnect wallet. Atrium reads positions across all four chains.' },
  { title: 'Set your limits', body: 'Six hard rules, from maximum leverage to chain concentration. Change them any time; every change is logged.' },
  { title: 'Approve or dismiss', body: 'When a rule is crossed, the agent proposes one specific action. It executes only if you approve it.' },
];

const EXAMPLE = {
  reasoning: [
    'This is your largest single exposure at $636,239 notional.',
    'Mark is 3.5% below entry; unrealized PnL is −$22,736.',
    'Funding is 0.0031%/h, so this long pays about $473 a day to stay open.',
    'Reducing by 25% brings it to 20.4% of equity. Margin stays allocated, so leverage falls to 5.46x and liquidation moves to 2,907.05.',
  ],
  inputs: [
    { label: 'Mark', value: '3,488.15' },
    { label: 'Entry', value: '3,612.80' },
    { label: 'Leverage', value: '7.78x' },
    { label: 'Liq. price', value: '3,101.92' },
    { label: 'Funding 1h', value: '0.0031%' },
    { label: 'Share of equity', value: '27.2%' },
  ],
  impact: [
    { label: 'Share of equity', from: '27.2%', to: '20.4%' },
    { label: 'Leverage', from: '7.78x', to: '5.46x' },
    { label: 'Liq. distance', from: '11.1%', to: '16.7%' },
    { label: 'Portfolio leverage', from: '1.37x', to: '1.31x' },
  ],
};

function AlertExample() {
  const [status, setStatus] = useState<AlertStatus>('pending');
  const reset = () => window.setTimeout(() => setStatus('pending'), 4200);
  return (
    <AlertCardView
      severity="critical"
      chain="hyperliquid"
      title="Reduce ETH-PERP by 25%"
      summary="ETH-PERP is 27.2% of equity, above your 25% position limit."
      reasoning={EXAMPLE.reasoning}
      inputs={EXAMPLE.inputs}
      impact={EXAMPLE.impact}
      actionDetail="Sell 45.600 ETH at market on Hyperliquid"
      ruleName="Max position size"
      createdLabel="4 min ago"
      venue="Hyperliquid"
      status={status}
      result="Sold 45.600 ETH at 3,487.45 on Hyperliquid."
      onApprove={() => {
        setStatus('executing');
        window.setTimeout(() => {
          setStatus('executed');
          reset();
        }, 1100);
      }}
      onDismiss={() => {
        setStatus('dismissed');
        reset();
      }}
    />
  );
}

const stepNumeral: Variants = {
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { duration: 0.9, ease: easeReveal } },
};

export function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-20 bg-ink text-white">
      <div className={cn(WRAP, 'py-24 sm:py-32')}>
        <Heading lines={['How it', 'works.']} inverse />
        <Stagger as="ol" className="mt-16 grid gap-12 md:grid-cols-3 md:gap-10" step={0.12}>
          {STEPS.map((s, i) => (
            <StaggerItem as="li" key={s.title} className="border-t-2 border-white/20 pt-6">
              <motion.span
                variants={stepNumeral}
                className="block origin-bottom-left text-[96px] font-semibold leading-[0.85] tracking-[-0.06em] text-primary sm:text-[120px]"
              >
                {i + 1}
              </motion.span>
              <h3 className="mt-6 text-[24px] font-semibold tracking-[-0.025em] text-white">{s.title}</h3>
              <p className="mt-3 text-[16px] leading-[1.6] text-white/65">{s.body}</p>
            </StaggerItem>
          ))}
        </Stagger>
        <div className="mt-24 grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <h3 className="display text-[40px] text-white sm:text-[56px]">
              <MaskLines lines={['Every', 'suggestion', 'shows its work.']} onView lineClassName={(i) => (i === 2 ? 'text-primary' : undefined)} />
            </h3>
            <Reveal delay={0.15}>
              <p className="mt-8 max-w-md text-[17px] leading-[1.6] text-white/65">
                This is a real suggestion card from the desk. Approve it or dismiss it to see what happens next.
              </p>
            </Reveal>
          </div>
          <Reveal delay={0.1} variant="scaleIn" className="rounded-[18px] bg-white p-2.5 sm:p-3">
            <AlertExample />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- Architecture */

export function ArchitectureTeaser() {
  return (
    <section className="bg-surface">
      <div className={cn(WRAP, 'grid items-center gap-16 py-24 sm:py-32 lg:grid-cols-[1fr_1.1fr]')}>
        <div>
          <Heading lines={['Chain-', 'agnostic', 'core.']} accentLast />
          <Reveal delay={0.15}>
            <p className="mt-8 max-w-md text-[18px] leading-[1.6] text-muted">
              The agent and risk engine reason about positions, never about RPC calls. Each chain is a connector that
              translates its venue into the same book.
            </p>
            <Link href="/architecture" className="link-draw tap relative mt-8 inline-block pb-1 text-[15px] font-semibold text-ink">
              Read the architecture
            </Link>
          </Reveal>
        </div>
        <Reveal delay={0.1} variant="scaleIn">
          <LayerDiagram compact />
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- Rules */

const RULES = [
  { name: 'Max leverage per position', current: '7.78x', limit: '10.0x', util: 0.78 },
  { name: 'Max daily loss', current: '1.42%', limit: '3.00%', util: 0.47 },
  { name: 'Max position size', current: '27.2%', limit: '25%', util: 1.09 },
  { name: 'Funding rate alert', current: '0.0062%/h', limit: '0.0050%/h', util: 1.24 },
  { name: 'Liquidation distance alert', current: '11.1%', limit: 'Min. 10.0%', util: 0.9 },
  { name: 'Chain concentration limit', current: '66.7%', limit: '75%', util: 0.89 },
];

export function RulesHighlight() {
  return (
    <section id="rules" className="scroll-mt-20 border-t-2 border-ink bg-bg">
      <div className={cn(WRAP, 'grid gap-16 py-24 sm:py-32 lg:grid-cols-[0.95fr_1.05fr]')}>
        <div>
          <Heading lines={['Hard limits.', 'Not', 'preferences.']} accentLast />
          <Reveal delay={0.15}>
            <p className="mt-8 max-w-md text-[18px] leading-[1.6] text-muted">
              Set six limits once. The agent checks every one on every update, flags whatever crosses them, and will not
              propose an action that breaks another.
            </p>
          </Reveal>
        </div>
        <Stagger as="ul" className="border-t-2 border-ink bg-surface" step={0.07} delay={0.1}>
            {RULES.map((r) => {
              const status = statusFor(r.util);
              return (
                <StaggerItem as="li" variant="slideIn" key={r.name} className="border-b border-line px-5 py-5 sm:px-6">
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-[15.5px] font-semibold text-ink">{r.name}</p>
                    <RiskIndicator status={status} />
                  </div>
                  <div className="mt-3 flex items-center gap-4">
                    <Meter utilization={r.util} status={status} className="h-2 flex-1" />
                    <span className="w-[176px] shrink-0 text-right text-[13px] tabular-nums text-muted">
                      <span className="font-semibold text-ink">{r.current}</span> / {r.limit}
                    </span>
                  </div>
                </StaggerItem>
              );
            })}
        </Stagger>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ FAQ */

const FAQ = [
  {
    q: 'Does Atrium hold my funds?',
    a: 'No. Funds stay in your wallets and venue accounts. On Hyperliquid, Atrium trades through an API wallet you approve, which can place orders but cannot withdraw.',
  },
  {
    q: 'Can the agent trade without my approval?',
    a: 'No. Every action waits for an explicit approval, and there is no auto-execute setting. Rules are checked again against the live book just before an approved order is sent.',
  },
  {
    q: 'Which wallets can I connect?',
    a: 'MetaMask, Rabby, Trust Wallet, Coinbase Wallet, and any wallet that supports WalletConnect, on desktop or mobile.',
  },
  {
    q: 'What does the kill switch do?',
    a: 'It halts execution on every connector, voids pending suggestions and disables approvals until you release it. Open positions are left exactly as they are.',
  },
  {
    q: 'Which chains are supported?',
    a: 'Hyperliquid is the primary connector, with perps, margin, funding and order execution. Solana, Ethereum and Base report spot balances into the same book.',
  },
  {
    q: 'Is every decision recorded?',
    a: 'Yes. Each suggestion, approval, dismissal, rule change and fill is written to the audit log with the inputs behind it, and the log can be exported.',
  },
];

function FaqItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <motion.li layout="position" transition={{ layout: springLayout }} className="border-t border-ink/15 first:border-t-0">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="group flex w-full items-center justify-between gap-6 py-7 text-left"
      >
        <span className="text-[19px] font-semibold tracking-[-0.02em] text-ink transition-colors group-hover:text-primary-strong sm:text-[22px]">
          {q}
        </span>
        <motion.span
          className={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-[background-color,border-color,color] duration-300',
            open ? 'border-primary bg-primary text-ink' : 'border-ink text-ink group-hover:border-primary',
          )}
          animate={{ rotate: open ? 45 : 0 }}
          whileTap={{ scale: 0.9 }}
          transition={springHover}
          aria-hidden
        >
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M10 4v12M4 10h12" strokeLinecap="round" />
          </svg>
        </motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div variants={expand} initial="hidden" animate="show" exit="exit">
            <p className="max-w-2xl pb-7 text-[16.5px] leading-[1.65] text-muted">{a}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  );
}

export function Faq() {
  return (
    <section id="faq" className="scroll-mt-20 bg-surface">
      <div className={cn(WRAP, 'grid gap-14 py-24 sm:py-32 lg:grid-cols-[0.8fr_1.2fr]')}>
        <Heading lines={['Questions.']} />
        <Reveal delay={0.1}>
          {/* One layout group, so opening an answer glides every later question down rather than jumping. */}
          <LayoutGroup>
            <ul className="border-y-2 border-ink">
              {FAQ.map((f) => (
                <FaqItem key={f.q} q={f.q} a={f.a} />
              ))}
            </ul>
          </LayoutGroup>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ Final CTA */

export function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-primary">
      <div className={cn(WRAP, 'relative z-10 py-28 sm:py-40')}>
        <h2 className="display text-[64px] text-white sm:text-[120px] xl:text-[168px]">
          <MaskLines lines={['Open', 'your desk.']} onView />
        </h2>
        <Reveal delay={0.2} className="mt-12 flex flex-col items-start gap-8 sm:flex-row sm:items-center">
          <Magnetic max={16}>
            <Link href="/app" className={buttonClasses('inverse', 'xl', CTA)}>
              Access app
            </Link>
          </Magnetic>
          <p className="max-w-sm text-[17px] font-medium leading-[1.55] text-ink">
            Connect a wallet and Atrium builds your book in seconds: every position, every rule, and the agent watching both.
          </p>
        </Reveal>
      </div>
      <div className="pointer-events-none absolute -right-24 top-1/2 hidden -translate-y-1/2 opacity-90 md:block" aria-hidden>
        <div className="animate-[breathe-slow_10s_ease-in-out_infinite] motion-reduce:animate-none">
          <LogoMark size={640} className="text-white/25" />
        </div>
      </div>
    </section>
  );
}
