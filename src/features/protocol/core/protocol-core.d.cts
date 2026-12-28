// Declaration surface for the CommonJS protocol core used by Jest and Next.js.
export const BASIS_POINTS: bigint;
export const MAX_SLIPPAGE_BPS: number;
export const MARKET_STATUS: Readonly<{
  UNINITIALIZED: 0;
  BATCH_OPEN: 1;
  CURVE_ACTIVE: 2;
  BUYS_PAUSED: 3;
  ALL_PAUSED: 4;
  GRADUATING: 5;
  GRADUATED: 6;
  CANCELLED: 7;
}>;
export const TRANSACTION_STAGE: Readonly<Record<string, string>>;

export type TradeSide = 'buy' | 'sell';

export interface RuntimeCoordinates {
  chainId: number | null;
  deploymentBlock: number | null;
  sourceSlug: string;
  environment: string;
  abiVersion: string;
  canonicalFlag: string;
  lmltAddress: string;
  factoryAddress: string;
  registryAddress: string;
  artistTradingRequested: boolean;
  genesisTradingRequested: boolean;
  marketLaunchRequested: boolean;
  graduationRequested: boolean;
  provenanceMatches: boolean;
  artistTradingEnabled: boolean;
  genesisTradingEnabled: boolean;
  marketLaunchEnabled: boolean;
  graduationEnabled: boolean;
  issues: readonly string[];
}

export interface TransactionState {
  stage: string;
  approvalHash: string | null;
  tradeHash: string | null;
  error: string | null;
}

export function minimumOutputForSlippage(
  quotedOutput: bigint,
  slippageBps: number
): bigint;
export function buildTradeDeadline(
  nowMilliseconds: number,
  ttlSeconds?: number
): bigint;
export function isExplicitlyEnabled(value: unknown): boolean;
export function validateRuntimeCoordinates(
  environment: Record<string, string | undefined>,
  manifest: {
    chainId: number;
    environment: string;
    abiVersion: string;
    sourceSlug: string;
    deploymentBlock: number;
    lmltAddress: string;
    factoryAddress: string;
    registryAddress: string;
    canonical: boolean;
    transactionsEnabled: boolean;
    runtimeHashesAvailable: boolean;
  }
): RuntimeCoordinates;
export function getTradePermission(input: {
  side: TradeSide;
  liveStatus: number | null | undefined;
  staticState: string;
  writesEnabled: boolean;
  walletConnected: boolean;
}): { allowed: boolean; reason: string | null };
export function initialTransactionState(): TransactionState;
export function transactionReducer(
  state: TransactionState,
  action: { type: string; hash?: string; error?: string }
): TransactionState;
