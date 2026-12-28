/* eslint-env jest */

const {
  MARKET_STATUS,
  TRANSACTION_STAGE,
  buildTradeDeadline,
  getTradePermission,
  initialTransactionState,
  minimumOutputForSlippage,
  transactionReducer,
  validateRuntimeCoordinates,
} = require('../core/protocol-core.cjs');

const rehearsalManifest = Object.freeze({
  chainId: 84532,
  environment: 'base-sepolia-rehearsal',
  abiVersion: 'limelight-v1',
  sourceSlug: 'base-sepolia-limelight-v1-f2',
  deploymentBlock: 46140407,
  lmltAddress: '0x4224218ed9b1A156f6B449f9ADCEe10729DeFeD4',
  factoryAddress: '0xf78bF2427011AFfAe64139505179e1C4d5c2FaFa',
  registryAddress: '0xaB54F35F7fBb3E2Ce02bCe1Bd947248A571d112a',
  canonical: false,
  transactionsEnabled: false,
  runtimeHashesAvailable: false,
});

describe('protocol amount safety', () => {
  test('applies basis-point slippage with downward bigint rounding', () => {
    expect(minimumOutputForSlippage(1_000_001n, 50)).toBe(995_000n);
    expect(minimumOutputForSlippage(10n, 0)).toBe(10n);
  });

  test('rejects unsafe slippage and deadline inputs', () => {
    expect(() => minimumOutputForSlippage(10n, 5_001)).toThrow(RangeError);
    expect(() => minimumOutputForSlippage(-1n, 50)).toThrow(TypeError);
    expect(() => buildTradeDeadline(1_000_000, 59)).toThrow(RangeError);
  });

  test('constructs a bounded uint48-compatible deadline', () => {
    expect(buildTradeDeadline(1_700_000_000_999, 600)).toBe(1_700_000_600n);
  });
});

describe('protocol deployment gates', () => {
  test('allows frozen defaults for read-only rehearsal data', () => {
    const result = validateRuntimeCoordinates({}, rehearsalManifest);
    expect(result.provenanceMatches).toBe(true);
    expect(result.artistTradingEnabled).toBe(false);
    expect(result.issues).toEqual([]);
  });

  test('never lets an environment flag promote a rehearsal deployment', () => {
    const result = validateRuntimeCoordinates(
      { NEXT_PUBLIC_ARTIST_TRADING_ENABLED: 'true' },
      rehearsalManifest
    );
    expect(result.artistTradingEnabled).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        'deployment-not-canonical',
        'manifest-transactions-disabled',
        'reviewed-runtime-hashes-unavailable',
      ])
    );
  });

  test('fails provenance closed on any exact-coordinate mismatch', () => {
    const result = validateRuntimeCoordinates(
      {
        NEXT_PUBLIC_PROTOCOL_CHAIN_ID: '8453',
        NEXT_PUBLIC_PROTOCOL_SOURCE_SLUG: 'almost-right',
        NEXT_PUBLIC_PROTOCOL_DEPLOYMENT_BLOCK: '46140408',
      },
      rehearsalManifest
    );
    expect(result.provenanceMatches).toBe(false);
    expect(result.artistTradingEnabled).toBe(false);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        'chain-id-mismatch',
        'source-slug-mismatch',
        'deployment-block-mismatch',
      ])
    );
  });

  test('keeps transaction categories independently gated', () => {
    const canonical = {
      ...rehearsalManifest,
      canonical: true,
      transactionsEnabled: true,
      runtimeHashesAvailable: true,
    };
    const result = validateRuntimeCoordinates(
      { NEXT_PUBLIC_ARTIST_TRADING_ENABLED: 'true' },
      canonical
    );
    expect(result.artistTradingEnabled).toBe(true);
    expect(result.genesisTradingEnabled).toBe(false);
    expect(result.marketLaunchEnabled).toBe(false);
    expect(result.graduationEnabled).toBe(false);
  });
});

describe('protocol market and receipt state', () => {
  test.each([
    ['graduated', 'buy'],
    ['halted', 'sell'],
    ['cancelled', 'buy'],
  ])('keeps the %s rehearsal market nontradeable', (staticState, side) => {
    expect(
      getTradePermission({
        side,
        staticState,
        liveStatus: MARKET_STATUS.CURVE_ACTIVE,
        writesEnabled: true,
        walletConnected: true,
      }).allowed
    ).toBe(false);
  });

  test('permits selling during buy-only pause but not all-pause', () => {
    expect(
      getTradePermission({
        side: 'sell',
        staticState: 'active',
        liveStatus: MARKET_STATUS.BUYS_PAUSED,
        writesEnabled: true,
        walletConnected: true,
      }).allowed
    ).toBe(true);
    expect(
      getTradePermission({
        side: 'sell',
        staticState: 'active',
        liveStatus: MARKET_STATUS.ALL_PAUSED,
        writesEnabled: true,
        walletConnected: true,
      }).allowed
    ).toBe(false);
  });

  test('tracks approval, trade receipt, reconciliation, and confirmation', () => {
    let state = initialTransactionState();
    state = transactionReducer(state, { type: 'REQUEST_APPROVAL' });
    expect(state.stage).toBe(TRANSACTION_STAGE.AWAITING_APPROVAL_SIGNATURE);
    state = transactionReducer(state, {
      type: 'APPROVAL_SUBMITTED',
      hash: '0xapproval',
    });
    state = transactionReducer(state, { type: 'REQUOTE' });
    state = transactionReducer(state, { type: 'SIMULATE' });
    state = transactionReducer(state, { type: 'REQUEST_TRADE' });
    state = transactionReducer(state, {
      type: 'TRADE_SUBMITTED',
      hash: '0xtrade',
    });
    state = transactionReducer(state, { type: 'RECONCILE' });
    state = transactionReducer(state, { type: 'CONFIRM' });
    expect(state).toEqual({
      stage: TRANSACTION_STAGE.CONFIRMED,
      approvalHash: '0xapproval',
      tradeHash: '0xtrade',
      error: null,
    });
  });

  test('does not misreport a receipt timeout as a confirmed failure', () => {
    const state = transactionReducer(
      {
        ...initialTransactionState(),
        stage: TRANSACTION_STAGE.TRADE_PENDING,
        tradeHash: '0xtrade',
      },
      { type: 'CONFIRMATION_UNKNOWN', error: 'Confirmation timed out.' }
    );
    expect(state.stage).toBe(TRANSACTION_STAGE.CONFIRMATION_UNKNOWN);
    expect(state.tradeHash).toBe('0xtrade');
  });
});
