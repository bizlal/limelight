'use strict';

const BASIS_POINTS = 10_000n;
const MAX_SLIPPAGE_BPS = 5_000;
const MIN_DEADLINE_SECONDS = 60;
const MAX_DEADLINE_SECONDS = 3_600;

const MARKET_STATUS = Object.freeze({
  UNINITIALIZED: 0,
  BATCH_OPEN: 1,
  CURVE_ACTIVE: 2,
  BUYS_PAUSED: 3,
  ALL_PAUSED: 4,
  GRADUATING: 5,
  GRADUATED: 6,
  CANCELLED: 7,
});

const TRANSACTION_STAGE = Object.freeze({
  IDLE: 'idle',
  CHECKING: 'checking',
  QUOTING: 'quoting',
  AWAITING_APPROVAL_SIGNATURE: 'awaiting-approval-signature',
  APPROVAL_PENDING: 'approval-pending',
  REQUOTING: 'requoting',
  SIMULATING: 'simulating',
  AWAITING_TRADE_SIGNATURE: 'awaiting-trade-signature',
  TRADE_PENDING: 'trade-pending',
  RECONCILING: 'reconciling',
  CONFIRMED: 'confirmed',
  CONFIRMATION_UNKNOWN: 'confirmation-unknown',
  FAILED: 'failed',
});

/**
 * Return a minimum-output value using integer-only, downward-rounded math.
 *
 * @param {bigint} quotedOutput
 * @param {number} slippageBps
 * @returns {bigint}
 */
function minimumOutputForSlippage(quotedOutput, slippageBps) {
  if (typeof quotedOutput !== 'bigint' || quotedOutput < 0n) {
    throw new TypeError('quotedOutput must be a non-negative bigint');
  }
  if (
    !Number.isInteger(slippageBps) ||
    slippageBps < 0 ||
    slippageBps > MAX_SLIPPAGE_BPS
  ) {
    throw new RangeError(
      `slippageBps must be an integer between 0 and ${MAX_SLIPPAGE_BPS}`
    );
  }

  return (quotedOutput * (BASIS_POINTS - BigInt(slippageBps))) / BASIS_POINTS;
}

/**
 * Build a uint48-compatible deadline from an explicit wall-clock value.
 *
 * @param {number} nowMilliseconds
 * @param {number} ttlSeconds
 * @returns {bigint}
 */
function buildTradeDeadline(nowMilliseconds, ttlSeconds = 600) {
  if (!Number.isFinite(nowMilliseconds) || nowMilliseconds < 0) {
    throw new TypeError('nowMilliseconds must be a non-negative number');
  }
  if (
    !Number.isInteger(ttlSeconds) ||
    ttlSeconds < MIN_DEADLINE_SECONDS ||
    ttlSeconds > MAX_DEADLINE_SECONDS
  ) {
    throw new RangeError(
      `ttlSeconds must be between ${MIN_DEADLINE_SECONDS} and ${MAX_DEADLINE_SECONDS}`
    );
  }

  return BigInt(Math.floor(nowMilliseconds / 1_000) + ttlSeconds);
}

/** @param {unknown} value */
function isExplicitlyEnabled(value) {
  return value === 'true';
}

/** @param {unknown} value */
function parseStrictInteger(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/**
 * Validate build-time protocol coordinates against an immutable deployment record.
 * A missing value may use the frozen read-only default, but writes additionally need a
 * canonical, transaction-enabled manifest. Environment variables cannot promote a
 * rehearsal manifest to canonical.
 *
 * @param {Record<string, string | undefined>} environment
 * @param {{chainId:number, environment:string, abiVersion:string, sourceSlug:string, deploymentBlock:number, lmltAddress:string, factoryAddress:string, registryAddress:string, canonical:boolean, transactionsEnabled:boolean, runtimeHashesAvailable:boolean}} manifest
 */
function validateRuntimeCoordinates(environment, manifest) {
  const issues = [];
  const chainId = parseStrictInteger(
    environment.NEXT_PUBLIC_PROTOCOL_CHAIN_ID || String(manifest.chainId)
  );
  const deploymentBlock = parseStrictInteger(
    environment.NEXT_PUBLIC_PROTOCOL_DEPLOYMENT_BLOCK ||
      String(manifest.deploymentBlock)
  );
  const sourceSlug =
    environment.NEXT_PUBLIC_PROTOCOL_SOURCE_SLUG || manifest.sourceSlug;
  const environmentName =
    environment.NEXT_PUBLIC_PROTOCOL_ENVIRONMENT || manifest.environment;
  const abiVersion =
    environment.NEXT_PUBLIC_PROTOCOL_ABI_VERSION || manifest.abiVersion;
  const canonicalFlag =
    environment.NEXT_PUBLIC_PROTOCOL_CANONICAL || String(manifest.canonical);
  const lmltAddress =
    environment.NEXT_PUBLIC_PROTOCOL_LMLT_ADDRESS || manifest.lmltAddress;
  const factoryAddress =
    environment.NEXT_PUBLIC_PROTOCOL_FACTORY_ADDRESS || manifest.factoryAddress;
  const registryAddress =
    environment.NEXT_PUBLIC_PROTOCOL_REGISTRY_ADDRESS ||
    manifest.registryAddress;

  if (chainId !== manifest.chainId) issues.push('chain-id-mismatch');
  if (deploymentBlock !== manifest.deploymentBlock) {
    issues.push('deployment-block-mismatch');
  }
  if (sourceSlug !== manifest.sourceSlug) issues.push('source-slug-mismatch');
  if (environmentName !== manifest.environment) {
    issues.push('environment-mismatch');
  }
  if (abiVersion !== manifest.abiVersion) issues.push('abi-version-mismatch');
  if (canonicalFlag !== String(manifest.canonical)) {
    issues.push('canonical-flag-mismatch');
  }
  if (
    typeof lmltAddress !== 'string' ||
    lmltAddress.toLowerCase() !== manifest.lmltAddress.toLowerCase()
  ) {
    issues.push('lmlt-address-mismatch');
  }
  if (
    typeof factoryAddress !== 'string' ||
    factoryAddress.toLowerCase() !== manifest.factoryAddress.toLowerCase()
  ) {
    issues.push('factory-address-mismatch');
  }
  if (
    typeof registryAddress !== 'string' ||
    registryAddress.toLowerCase() !== manifest.registryAddress.toLowerCase()
  ) {
    issues.push('registry-address-mismatch');
  }

  const artistTradingRequested = isExplicitlyEnabled(
    environment.NEXT_PUBLIC_ARTIST_TRADING_ENABLED
  );
  const genesisTradingRequested = isExplicitlyEnabled(
    environment.NEXT_PUBLIC_LMLT_GENESIS_TRADING_ENABLED
  );
  const marketLaunchRequested = isExplicitlyEnabled(
    environment.NEXT_PUBLIC_MARKET_LAUNCH_ENABLED
  );
  const graduationRequested = isExplicitlyEnabled(
    environment.NEXT_PUBLIC_GRADUATION_ENABLED
  );
  const anyWritesRequested =
    artistTradingRequested ||
    genesisTradingRequested ||
    marketLaunchRequested ||
    graduationRequested;
  if (anyWritesRequested && !manifest.canonical) {
    issues.push('deployment-not-canonical');
  }
  if (anyWritesRequested && !manifest.transactionsEnabled) {
    issues.push('manifest-transactions-disabled');
  }
  if (artistTradingRequested && !manifest.runtimeHashesAvailable) {
    issues.push('reviewed-runtime-hashes-unavailable');
  }

  const provenanceMatches = issues.every(
    (issue) =>
      issue !== 'chain-id-mismatch' &&
      issue !== 'deployment-block-mismatch' &&
      issue !== 'source-slug-mismatch' &&
      issue !== 'environment-mismatch' &&
      issue !== 'abi-version-mismatch' &&
      issue !== 'canonical-flag-mismatch' &&
      issue !== 'lmlt-address-mismatch' &&
      issue !== 'factory-address-mismatch' &&
      issue !== 'registry-address-mismatch'
  );

  return Object.freeze({
    chainId,
    deploymentBlock,
    sourceSlug,
    environment: environmentName,
    abiVersion,
    canonicalFlag,
    lmltAddress,
    factoryAddress,
    registryAddress,
    artistTradingRequested,
    genesisTradingRequested,
    marketLaunchRequested,
    graduationRequested,
    provenanceMatches,
    artistTradingEnabled:
      artistTradingRequested &&
      provenanceMatches &&
      manifest.canonical &&
      manifest.transactionsEnabled &&
      manifest.runtimeHashesAvailable,
    genesisTradingEnabled:
      genesisTradingRequested &&
      provenanceMatches &&
      manifest.canonical &&
      manifest.transactionsEnabled,
    marketLaunchEnabled:
      marketLaunchRequested &&
      provenanceMatches &&
      manifest.canonical &&
      manifest.transactionsEnabled,
    graduationEnabled:
      graduationRequested &&
      provenanceMatches &&
      manifest.canonical &&
      manifest.transactionsEnabled,
    issues: Object.freeze(issues),
  });
}

/**
 * @param {{side:'buy'|'sell', liveStatus:number|null|undefined, staticState:string, writesEnabled:boolean, walletConnected:boolean}} input
 */
function getTradePermission(input) {
  const staticReasons = {
    graduated:
      'This rehearsal market has graduated; its bonding curve no longer accepts trades.',
    halted:
      'This rehearsal market is fully paused. Buying and selling are unavailable.',
    cancelled: 'This rehearsal market was cancelled and cannot be traded.',
  };

  if (staticReasons[input.staticState]) {
    return { allowed: false, reason: staticReasons[input.staticState] };
  }
  if (input.liveStatus == null) {
    return {
      allowed: false,
      reason:
        'Live contract status must be verified before a transaction can start.',
    };
  }
  if (input.side === 'buy' && input.liveStatus !== MARKET_STATUS.CURVE_ACTIVE) {
    return {
      allowed: false,
      reason:
        'The live contract does not currently allow bonding-curve purchases.',
    };
  }
  if (
    input.side === 'sell' &&
    input.liveStatus !== MARKET_STATUS.CURVE_ACTIVE &&
    input.liveStatus !== MARKET_STATUS.BUYS_PAUSED
  ) {
    return {
      allowed: false,
      reason: 'The live contract does not currently allow bonding-curve sales.',
    };
  }
  if (!input.writesEnabled) {
    return {
      allowed: false,
      reason:
        'Transactions are disabled until a canonical deployment manifest is approved and this build explicitly enables writes.',
    };
  }
  if (!input.walletConnected) {
    return {
      allowed: false,
      reason: 'Connect a wallet before trading.',
    };
  }

  return { allowed: true, reason: null };
}

/**
 * @param {{stage:string, approvalHash?:string|null, tradeHash?:string|null, error?:string|null}} state
 * @param {{type:string, hash?:string, error?:string}} action
 */
function transactionReducer(state, action) {
  switch (action.type) {
    case 'RESET':
      return initialTransactionState();
    case 'CHECK':
      return {
        ...initialTransactionState(),
        stage: TRANSACTION_STAGE.CHECKING,
      };
    case 'QUOTE':
      return { ...state, stage: TRANSACTION_STAGE.QUOTING, error: null };
    case 'REQUEST_APPROVAL':
      return {
        ...state,
        stage: TRANSACTION_STAGE.AWAITING_APPROVAL_SIGNATURE,
        error: null,
      };
    case 'APPROVAL_SUBMITTED':
      return {
        ...state,
        stage: TRANSACTION_STAGE.APPROVAL_PENDING,
        approvalHash: action.hash || null,
      };
    case 'REQUOTE':
      return { ...state, stage: TRANSACTION_STAGE.REQUOTING };
    case 'SIMULATE':
      return { ...state, stage: TRANSACTION_STAGE.SIMULATING };
    case 'REQUEST_TRADE':
      return {
        ...state,
        stage: TRANSACTION_STAGE.AWAITING_TRADE_SIGNATURE,
      };
    case 'TRADE_SUBMITTED':
      return {
        ...state,
        stage: TRANSACTION_STAGE.TRADE_PENDING,
        tradeHash: action.hash || null,
      };
    case 'RECONCILE':
      return { ...state, stage: TRANSACTION_STAGE.RECONCILING };
    case 'CONFIRM':
      return { ...state, stage: TRANSACTION_STAGE.CONFIRMED, error: null };
    case 'CONFIRMATION_UNKNOWN':
      return {
        ...state,
        stage: TRANSACTION_STAGE.CONFIRMATION_UNKNOWN,
        error:
          action.error ||
          'The transaction was submitted, but confirmation could not be verified.',
      };
    case 'FAIL':
      return {
        ...state,
        stage: TRANSACTION_STAGE.FAILED,
        error: action.error || 'Transaction failed',
      };
    default:
      return state;
  }
}

function initialTransactionState() {
  return {
    stage: TRANSACTION_STAGE.IDLE,
    approvalHash: null,
    tradeHash: null,
    error: null,
  };
}

module.exports = {
  BASIS_POINTS,
  MARKET_STATUS,
  MAX_SLIPPAGE_BPS,
  TRANSACTION_STAGE,
  buildTradeDeadline,
  getTradePermission,
  initialTransactionState,
  isExplicitlyEnabled,
  minimumOutputForSlippage,
  transactionReducer,
  validateRuntimeCoordinates,
};
