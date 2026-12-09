'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { describeFill, scanForAlerts } from '@/lib/agent';
import { CHAINS } from '@/lib/chains';
import { simulateAction } from '@/lib/execution';
import { fmtPrice, fmtSignedUsd, fmtSize, fmtUsd } from '@/lib/format';
import { createDesk, DEFAULT_NOTIFICATIONS, DEFAULT_RULES } from '@/lib/mock-data';
import { computePortfolio, ruleDisplay } from '@/lib/risk';
import type {
  Alert,
  AuditEntry,
  CashBalance,
  Chain,
  ChainFilter,
  ConnectorStatus,
  NotificationPrefs,
  PortfolioSnapshot,
  Position,
  PriceState,
  RiskRule,
  RuleEvaluation,
  RuleId,
} from '@/lib/types';
import { toast } from './useToastStore';

export type WalletSource = 'wallet' | 'demo';
export type DeskStatus = 'idle' | 'loading' | 'ready';

export interface ApprovalResult {
  ok: boolean;
  message: string;
}

export interface AtriumState {
  hydrated: boolean;

  // Wallet
  isConnected: boolean;
  address: string | null;
  source: WalletSource | null;

  // Portfolio
  deskStatus: DeskStatus;
  portfolio: PortfolioSnapshot;
  evaluations: Record<RuleId, RuleEvaluation> | null;

  // Data
  prices: Record<string, PriceState>;
  positions: Position[];
  balances: CashBalance[];
  alerts: Alert[];
  auditLog: AuditEntry[];
  rules: RiskRule[];
  connectors: ConnectorStatus[];
  suppressed: Record<string, number>;
  lastTickAt: number;

  // UI
  isKillSwitchActive: boolean;
  killSwitchAt: number | null;
  selectedChain: ChainFilter;
  notifications: NotificationPrefs;

  // Actions
  connectWallet: (address: string, source?: WalletSource) => void;
  disconnect: () => void;
  loadDesk: () => void;
  tick: () => void;
  approveAlert: (id: string) => ApprovalResult;
  dismissAlert: (id: string) => void;
  updateRule: (id: RuleId, value: number) => void;
  activateKillSwitch: () => void;
  releaseKillSwitch: () => void;
  setSelectedChain: (chain: ChainFilter) => void;
  setNotification: (key: keyof NotificationPrefs, value: boolean) => void;
  retryConnector: (chain: Chain) => void;
}

const EMPTY_PORTFOLIO: PortfolioSnapshot = {
  totalEquity: 0,
  unrealizedPnl: 0,
  portfolioLeverage: 0,
  dailyLossPercent: 0,
  dailyLossLimit: 3,
  dailyPnl: 0,
  startOfDayEquity: 0,
  grossExposure: 0,
  netExposure: 0,
  chainExposure: { hyperliquid: 0, solana: 0, ethereum: 0, base: 0 },
  riskScore: 0,
};

const SUPPRESS_MS = 30 * 60_000;
const LOAD_MS = 950;
const EXECUTE_MS = 1100;
const RESOLVED_MS = 1700;
const DISMISSED_MS = 900;

let loadTimer: ReturnType<typeof setTimeout> | null = null;
let auditSeq = 0;
const auditId = () => `au-live-${Date.now()}-${++auditSeq}`;

/** Box–Muller normal sample */
function gauss(): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function pastTense(alert: Alert, fillQty: string, asset: string): string {
  const a = alert.action;
  if (a.type === 'hedge') return `Hedged ${asset} spot with a ${fillQty} perp short`;
  const rest = a.label.replace(/^(Reduce|Trim|Close)\s+/, '');
  if (a.type === 'close') return `Closed ${rest}`;
  return `${a.label.startsWith('Trim') ? 'Trimmed' : 'Reduced'} ${rest}`;
}

export const useAtriumStore = create<AtriumState>()(
  persist(
    (set, get) => {
      /** Recompute derived portfolio and rule state from the current book. */
      const derive = (
        positions: Position[],
        balances: CashBalance[],
        rules: RiskRule[],
        sod: number,
      ) => computePortfolio(positions, balances, rules, sod);

      const appendAudit = (entries: AuditEntry[]) =>
        [...entries, ...get().auditLog].sort((a, b) => b.timestamp - a.timestamp);

      const scan = (now: number) => {
        const s = get();
        if (s.isKillSwitchActive || s.deskStatus !== 'ready') return;
        const fresh = scanForAlerts({
          positions: s.positions,
          balances: s.balances,
          rules: s.rules,
          existing: s.alerts,
          suppressed: s.suppressed,
          now,
        });
        if (!fresh.length) return;
        set({
          alerts: [...fresh, ...s.alerts],
          auditLog: appendAudit(
            fresh.map((a) => ({
              id: auditId(),
              timestamp: now,
              chain: a.chain,
              kind: 'suggestion' as const,
              actor: 'agent' as const,
              title: `Suggested: ${a.action.label}`,
              reasoning: a.summary,
              outcome: 'raised' as const,
            })),
          ),
        });
        const first = fresh[0];
        const prefs = get().notifications;
        if (first.severity === 'critical' ? prefs.critical : prefs.approaching) {
          toast.info(`New suggestion: ${first.action.label}`, first.summary);
        }
      };

      return {
        hydrated: false,
        isConnected: false,
        address: null,
        source: null,
        deskStatus: 'idle',
        portfolio: EMPTY_PORTFOLIO,
        evaluations: null,
        prices: {},
        positions: [],
        balances: [],
        alerts: [],
        auditLog: [],
        rules: DEFAULT_RULES,
        connectors: [],
        suppressed: {},
        lastTickAt: 0,
        isKillSwitchActive: false,
        killSwitchAt: null,
        selectedChain: 'all',
        notifications: DEFAULT_NOTIFICATIONS,

        connectWallet: (address, source = 'wallet') => {
          const s = get();
          if (s.isConnected && s.address?.toLowerCase() === address.toLowerCase() && s.deskStatus !== 'idle') return;
          set({ isConnected: true, address, source });
          get().loadDesk();
        },

        disconnect: () => {
          if (loadTimer) clearTimeout(loadTimer);
          loadTimer = null;
          set({
            isConnected: false,
            address: null,
            source: null,
            deskStatus: 'idle',
            portfolio: EMPTY_PORTFOLIO,
            evaluations: null,
            prices: {},
            positions: [],
            balances: [],
            alerts: [],
            auditLog: [],
            connectors: [],
            suppressed: {},
            selectedChain: 'all',
          });
        },

        loadDesk: () => {
          const { address, deskStatus } = get();
          if (!address || deskStatus === 'loading') return;
          set({ deskStatus: 'loading' });
          if (loadTimer) clearTimeout(loadTimer);
          loadTimer = setTimeout(() => {
            loadTimer = null;
            const s = get();
            if (!s.isConnected || !s.address) return;
            const now = Date.now();
            const { startOfDayEquity, ...desk } = createDesk(s.address, s.rules, now);
            const { portfolio, evaluations } = derive(desk.positions, desk.balances, s.rules, startOfDayEquity);
            set({
              ...desk,
              alerts: s.isKillSwitchActive ? [] : desk.alerts,
              portfolio,
              evaluations,
              deskStatus: 'ready',
              lastTickAt: now,
              suppressed: {},
            });
          }, LOAD_MS);
        },

        tick: () => {
          const s = get();
          if (s.deskStatus !== 'ready') return;
          const now = Date.now();
          const stale = new Set(
            s.connectors.filter((c) => c.state !== 'synced').map((c) => c.chain),
          );
          // Assets held only on a stale connector keep their last good price.
          const frozen = new Set(
            Object.keys(s.prices).filter((asset) => {
              const holders = s.positions.filter((p) => p.asset === asset);
              return holders.length > 0 && holders.every((p) => stale.has(p.chain));
            }),
          );

          const prices: Record<string, PriceState> = {};
          for (const [asset, ps] of Object.entries(s.prices)) {
            if (frozen.has(asset)) {
              prices[asset] = ps;
              continue;
            }
            const revert = 0.04 * (ps.anchor / ps.price - 1);
            const next = ps.price * (1 + ps.vol * gauss() + revert);
            prices[asset] = { ...ps, price: next };
          }

          const positions = s.positions.map((p) => {
            const price = prices[p.asset]?.price ?? p.markPrice;
            let fundingRate = p.fundingRate;
            if (fundingRate != null) {
              const drift = 0.0000012 * gauss();
              fundingRate = fundingRate + drift;
            }
            return { ...p, markPrice: price, fundingRate };
          });

          const connectors = s.connectors.map((c) => (c.state === 'synced' ? { ...c, lastSync: now } : c));
          const { portfolio, evaluations } = derive(positions, s.balances, s.rules, s.portfolio.startOfDayEquity);
          set({ prices, positions, connectors, portfolio, evaluations, lastTickAt: now });
          scan(now);
        },

        approveAlert: (id) => {
          const s = get();
          const alert = s.alerts.find((a) => a.id === id);
          if (!alert || alert.status !== 'pending') {
            return { ok: false, message: 'This suggestion is no longer pending.' };
          }
          if (s.isKillSwitchActive) {
            return { ok: false, message: 'Execution is locked by the kill switch.' };
          }
          set({ alerts: s.alerts.map((a) => (a.id === id ? { ...a, status: 'executing' as const } : a)) });

          setTimeout(() => {
            const cur = get();
            const live = cur.alerts.find((a) => a.id === id);
            if (!live || live.status !== 'executing' || cur.isKillSwitchActive) return;
            const now = Date.now();
            const sim = simulateAction(cur.positions, cur.balances, live.action, now);
            if (!sim.fill) {
              set({ alerts: cur.alerts.filter((a) => a.id !== id) });
              toast.danger('Nothing executed', 'The position changed before the order was sent.');
              return;
            }
            const fill = sim.fill;
            const qty = `${fmtSize(fill.qty, fill.asset)} ${fill.asset}`;
            const details = [
              { label: 'Filled', value: qty },
              { label: 'Avg. price', value: fmtPrice(fill.price) },
              { label: 'Fee', value: fmtUsd(fill.fee) },
            ];
            if (live.action.type !== 'hedge') details.push({ label: 'Realized', value: fmtSignedUsd(fill.realized) });
            details.push({ label: 'Order', value: fill.orderId });
            const result = `${describeFill(live, fill)} on ${CHAINS[fill.chain].name}.`;
            const { portfolio, evaluations } = derive(
              sim.positions,
              sim.balances,
              cur.rules,
              cur.portfolio.startOfDayEquity,
            );
            set({
              positions: sim.positions,
              balances: sim.balances,
              alerts: cur.alerts.map((a) => (a.id === id ? { ...a, status: 'executed' as const, result } : a)),
              portfolio,
              evaluations,
              suppressed: { ...cur.suppressed, [live.key]: now + SUPPRESS_MS },
              auditLog: appendAudit([
                {
                  id: auditId(),
                  timestamp: now,
                  chain: fill.chain,
                  kind: 'execution',
                  actor: 'user',
                  title: pastTense(live, qty, fill.asset),
                  reasoning: `Approved by trader. ${live.summary}`,
                  outcome: 'executed',
                  details,
                  ref: fill.orderId,
                },
              ]),
            });
            if (get().notifications.executions) toast.success('Executed', result);
            setTimeout(() => set({ alerts: get().alerts.filter((a) => a.id !== id) }), RESOLVED_MS);
          }, EXECUTE_MS);

          return { ok: true, message: 'Executing' };
        },

        dismissAlert: (id) => {
          const s = get();
          const alert = s.alerts.find((a) => a.id === id);
          if (!alert || alert.status !== 'pending') return;
          const now = Date.now();
          const label = alert.action.label;
          set({
            alerts: s.alerts.map((a) => (a.id === id ? { ...a, status: 'dismissed' as const } : a)),
            suppressed: { ...s.suppressed, [alert.key]: now + SUPPRESS_MS },
            auditLog: appendAudit([
              {
                id: auditId(),
                timestamp: now,
                chain: alert.chain,
                kind: 'suggestion',
                actor: 'user',
                title: `Dismissed: ${label.charAt(0).toLowerCase()}${label.slice(1)}`,
                reasoning: `${alert.summary} Dismissed by trader. The agent will not raise it again for 30 minutes.`,
                outcome: 'dismissed',
              },
            ]),
          });
          setTimeout(() => set({ alerts: get().alerts.filter((a) => a.id !== id) }), DISMISSED_MS);
        },

        updateRule: (id, value) => {
          const s = get();
          const rule = s.rules.find((r) => r.id === id);
          if (!rule || rule.value === value) return;
          const rules = s.rules.map((r) => (r.id === id ? { ...r, value } : r));
          const now = Date.now();
          const patch: Partial<AtriumState> = { rules };
          if (s.deskStatus === 'ready') {
            const { portfolio, evaluations } = derive(s.positions, s.balances, rules, s.portfolio.startOfDayEquity);
            patch.portfolio = portfolio;
            patch.evaluations = evaluations;
            patch.auditLog = appendAudit([
              {
                id: auditId(),
                timestamp: now,
                chain: null,
                kind: 'rule',
                actor: 'user',
                title: `${rule.name} changed from ${ruleDisplay(rule.value, rule.unit, rule.decimals)} to ${ruleDisplay(value, rule.unit, rule.decimals)}`,
                reasoning: 'Edited from Risk rules. Takes effect on the next check, for every open and future position.',
                outcome: 'updated',
              },
            ]);
          }
          set(patch);
          scan(now);
        },

        activateKillSwitch: () => {
          const s = get();
          if (s.isKillSwitchActive) return;
          const now = Date.now();
          const voided = s.alerts.filter((a) => a.status === 'pending' || a.status === 'executing');
          set({
            isKillSwitchActive: true,
            killSwitchAt: now,
            alerts: [],
            auditLog: appendAudit([
              {
                id: auditId(),
                timestamp: now,
                chain: null,
                kind: 'kill-switch',
                actor: 'user',
                title: 'Kill switch engaged',
                reasoning: `Agent execution halted on all connectors. ${voided.length} pending ${voided.length === 1 ? 'suggestion was' : 'suggestions were'} voided. Open positions were not changed.`,
                outcome: 'engaged',
                details: voided.length
                  ? voided.map((a, i) => ({ label: `Voided ${i + 1}`, value: a.action.label }))
                  : undefined,
              },
            ]),
          });
        },

        releaseKillSwitch: () => {
          const s = get();
          if (!s.isKillSwitchActive) return;
          const now = Date.now();
          set({
            isKillSwitchActive: false,
            killSwitchAt: null,
            auditLog: appendAudit([
              {
                id: auditId(),
                timestamp: now,
                chain: null,
                kind: 'kill-switch',
                actor: 'user',
                title: 'Kill switch released',
                reasoning: 'Execution re-enabled. The agent resumes checks and will raise suggestions on the next pass.',
                outcome: 'released',
              },
            ]),
          });
        },

        setSelectedChain: (chain) => set({ selectedChain: chain }),

        setNotification: (key, value) => set({ notifications: { ...get().notifications, [key]: value } }),

        retryConnector: (chain) => {
          set({
            connectors: get().connectors.map((c) => (c.chain === chain ? { ...c, state: 'syncing' as const } : c)),
          });
          setTimeout(() => {
            const now = Date.now();
            set({
              connectors: get().connectors.map((c) =>
                c.chain === chain ? { ...c, state: 'synced' as const, lastSync: now, note: undefined } : c,
              ),
              auditLog: appendAudit([
                {
                  id: auditId(),
                  timestamp: now,
                  chain,
                  kind: 'system',
                  actor: 'system',
                  title: `${CHAINS[chain].name} connector recovered`,
                  reasoning: 'Retried from Settings. Balances and prices re-read successfully.',
                  outcome: 'synced',
                },
              ]),
            });
            toast.success(`${CHAINS[chain].name} synced`, 'Balances and prices are current.');
          }, 1600);
        },
      };
    },
    {
      name: 'atrium-desk',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      skipHydration: true,
      partialize: (s) => ({
        isConnected: s.isConnected,
        address: s.address,
        source: s.source,
        rules: s.rules,
        isKillSwitchActive: s.isKillSwitchActive,
        killSwitchAt: s.killSwitchAt,
        notifications: s.notifications,
      }),
    },
  ),
);
