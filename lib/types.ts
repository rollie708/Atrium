export type Chain = 'hyperliquid' | 'solana' | 'ethereum' | 'base';
export type ChainFilter = Chain | 'all';
export type Side = 'long' | 'short';
export type PositionKind = 'perp' | 'spot';

export interface Position {
  id: string;
  chain: Chain;
  venue: string;
  asset: string;
  symbol: string;
  kind: PositionKind;
  side: Side;
  /** Base units */
  size: number;
  entryPrice: number;
  markPrice: number;
  /** Isolated margin allocated to a perp. 0 for spot. */
  margin: number;
  liqPrice: number | null;
  /** Hourly funding rate as a fraction (0.000125 = 0.0125% per hour). Positive: longs pay. */
  fundingRate: number | null;
  openedAt: number;
}

export interface CashBalance {
  chain: Chain;
  asset: string;
  amount: number;
}

export interface PriceState {
  price: number;
  anchor: number;
  vol: number;
}

export type RuleId =
  | 'max-leverage'
  | 'max-daily-loss'
  | 'max-position-size'
  | 'funding-threshold'
  | 'liq-distance'
  | 'chain-concentration';

export type RuleUnit = 'x' | '%' | '%/h';
export type RuleStatus = 'within' | 'approaching' | 'breached';

export interface RiskRule {
  id: RuleId;
  name: string;
  description: string;
  value: number;
  unit: RuleUnit;
  min: number;
  max: number;
  step: number;
  decimals: number;
  /** 'max': current must stay below value. 'min': current must stay above value. */
  direction: 'max' | 'min';
}

export interface RuleEvaluation {
  ruleId: RuleId;
  current: number;
  limit: number;
  /** current / limit for max rules, limit / current for min rules */
  utilization: number;
  status: RuleStatus;
  subject: string;
  positionId?: string;
}

export type Severity = 'critical' | 'warning' | 'advisory';
export type ActionType = 'reduce' | 'close' | 'hedge';

export interface SuggestedAction {
  type: ActionType;
  positionId: string;
  /** Fraction of the position to reduce or, for hedges, the size in base units to short. */
  fraction: number;
  hedgeSize?: number;
  label: string;
  detail: string;
}

export interface DetailRow {
  label: string;
  value: string;
}

export type AlertStatus = 'pending' | 'executing' | 'executed' | 'dismissed';

export interface Alert {
  id: string;
  status: AlertStatus;
  /** Fill summary once executed */
  result?: string;
  key: string;
  severity: Severity;
  ruleId: RuleId;
  positionId: string;
  chain: Chain;
  title: string;
  summary: string;
  reasoning: string[];
  inputs: DetailRow[];
  action: SuggestedAction;
  createdAt: number;
}

export type AuditKind = 'suggestion' | 'execution' | 'rule' | 'system' | 'kill-switch';
export type AuditOutcome =
  | 'raised'
  | 'executed'
  | 'dismissed'
  | 'expired'
  | 'withheld'
  | 'voided'
  | 'updated'
  | 'synced'
  | 'engaged'
  | 'released'
  | 'failed';

export interface AuditEntry {
  id: string;
  timestamp: number;
  chain: Chain | null;
  kind: AuditKind;
  actor: 'agent' | 'user' | 'system';
  title: string;
  reasoning: string;
  outcome: AuditOutcome;
  details?: DetailRow[];
  ref?: string;
}

export type ConnectorState = 'synced' | 'syncing' | 'delayed';

export interface ConnectorStatus {
  chain: Chain;
  state: ConnectorState;
  lastSync: number;
  account: string;
  note?: string;
}

export interface NotificationPrefs {
  critical: boolean;
  approaching: boolean;
  executions: boolean;
  dailySummary: boolean;
  email: boolean;
  telegram: boolean;
}

export interface PortfolioSnapshot {
  totalEquity: number;
  unrealizedPnl: number;
  portfolioLeverage: number;
  dailyLossPercent: number;
  dailyLossLimit: number;
  dailyPnl: number;
  startOfDayEquity: number;
  grossExposure: number;
  netExposure: number;
  chainExposure: Record<Chain, number>;
  riskScore: number;
}
