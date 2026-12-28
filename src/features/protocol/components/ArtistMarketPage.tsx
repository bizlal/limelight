import Link from 'next/link';
import { useCallback, useState } from 'react';

import { TRANSACTION_STAGE, type TradeSide } from '../core/protocol-core.cjs';
import {
  formatAddress,
  formatBasisPoints,
  formatSpotPriceX96,
  formatTimestamp,
  formatTokenAmount,
  marketStatusLabel,
} from '../format';
import { useArtistMarketSnapshot } from '../hooks/useArtistMarketSnapshot';
import {
  useArtistQuote,
  useArtistTradeExecution,
} from '../hooks/useArtistTrade';
import {
  explorerAddressUrl,
  explorerTransactionUrl,
  resolveRehearsalMarket,
  type RehearsalArtistMarket,
} from '../manifest';
import styles from '../styles/protocol.module.css';
import { ProtocolHead, ProtocolPage, StatusNotice } from './ProtocolPrimitives';

const stageLabels: Record<string, string> = {
  [TRANSACTION_STAGE.CHECKING]: 'Checking every transaction gate…',
  [TRANSACTION_STAGE.QUOTING]: 'Refreshing the onchain quote…',
  [TRANSACTION_STAGE.AWAITING_APPROVAL_SIGNATURE]:
    'Confirm the exact token approval in your wallet.',
  [TRANSACTION_STAGE.APPROVAL_PENDING]: 'Waiting for approval confirmation…',
  [TRANSACTION_STAGE.REQUOTING]: 'Approval confirmed. Requoting current state…',
  [TRANSACTION_STAGE.SIMULATING]: 'Simulating the final trade…',
  [TRANSACTION_STAGE.AWAITING_TRADE_SIGNATURE]:
    'Simulation passed. Confirm the trade in your wallet.',
  [TRANSACTION_STAGE.TRADE_PENDING]: 'Trade submitted. Waiting for receipt…',
  [TRANSACTION_STAGE.RECONCILING]:
    'Receipt verified. Reconciling balances and market state…',
  [TRANSACTION_STAGE.CONFIRMED]: 'Trade confirmed and reconciled.',
  [TRANSACTION_STAGE.CONFIRMATION_UNKNOWN]:
    'Confirmation is unknown. Check the explorer before retrying.',
  [TRANSACTION_STAGE.FAILED]: 'Transaction did not complete.',
};

export function ArtistMarketRoute({
  address,
}: {
  address: string | string[] | undefined;
}) {
  const market = resolveRehearsalMarket(address);
  if (!market) return <UnknownArtistMarket address={address} />;
  return <ResolvedArtistMarket market={market} />;
}

function UnknownArtistMarket({
  address,
}: {
  address: string | string[] | undefined;
}) {
  const value = Array.isArray(address) ? address[0] : address;
  return (
    <>
      <ProtocolHead
        title="Unknown artist market"
        description="This address is not part of the reviewed Limelight deployment manifest."
      />
      <ProtocolPage crumbs={[{ label: 'Unknown market' }]}>
        <div className={styles.emptyState}>
          <h2>Market not in the reviewed manifest</h2>
          <p>
            {value
              ? `${value} is not a token or curve address in the frozen f2 rehearsal.`
              : 'No market address was supplied.'}
          </p>
          <Link className={styles.cardLink} href="/protocol#artist-markets">
            View reviewed markets <span aria-hidden="true">→</span>
          </Link>
        </div>
      </ProtocolPage>
    </>
  );
}

function ResolvedArtistMarket({ market }: { market: RehearsalArtistMarket }) {
  const snapshot = useArtistMarketSnapshot(market);
  const [side, setSide] = useState<TradeSide>('buy');
  const [amountText, setAmountText] = useState('');
  const [slippageBps, setSlippageBps] = useState(50);
  const liveStatus = snapshot.liveStatus ?? snapshot.reserves?.status ?? null;
  const quote = useArtistQuote({ market, side, amountText, liveStatus });
  const reconcile = useCallback(async () => {
    await snapshot.refetch();
  }, [snapshot]);
  const trade = useArtistTradeExecution({
    market,
    side,
    amountIn: quote.amountIn,
    liveStatus,
    slippageBps,
    reconcile,
  });
  const inputSymbol = side === 'buy' ? 'LMLT' : market.symbol;
  const outputSymbol = side === 'buy' ? market.symbol : 'LMLT';
  const transactionBusy = ![
    TRANSACTION_STAGE.IDLE,
    TRANSACTION_STAGE.CONFIRMED,
    TRANSACTION_STAGE.CONFIRMATION_UNKNOWN,
    TRANSACTION_STAGE.FAILED,
  ].includes(trade.transaction.stage);
  const buttonDisabled =
    !trade.permission.allowed || quote.amountIn == null || transactionBusy;

  return (
    <>
      <ProtocolHead
        title={`${market.displayName} · ${market.symbol}`}
        description={`${market.displayName} artist-token bonding curve rehearsal on Base Sepolia.`}
      />
      <ProtocolPage
        crumbs={[
          { label: 'Artist markets', href: '/protocol#artist-markets' },
          { label: market.symbol },
        ]}
      >
        <header className={styles.hero}>
          <div className={styles.heroContent}>
            <span className={styles.eyebrow}>Artist market rehearsal</span>
            <h1>
              {market.displayName} <span aria-hidden="true">·</span> $
              {market.symbol}
            </h1>
            <p>{market.description}</p>
            <div className={styles.heroMeta}>
              <span>
                <strong>Manifest</strong> {market.state}
              </span>
              <span>
                <strong>Live contract</strong>{' '}
                {snapshot.isLoading
                  ? 'Loading…'
                  : marketStatusLabel(liveStatus)}
              </span>
              <span>
                <strong>Token</strong> {formatAddress(market.token)}
              </span>
            </div>
          </div>
        </header>

        <StatusNotice>
          {market.stateDetail} Transactions are blocked by the immutable
          rehearsal manifest, independent feature flags, missing reviewed
          runtime hashes, and live contract state. The form below documents the
          complete safe flow; it cannot submit against this market.
        </StatusNotice>

        <div className={styles.marketLayout}>
          <section
            className={styles.detailsCard}
            aria-labelledby="market-state"
          >
            <div className={styles.inlineRow}>
              <span className={styles.statusPill} data-state={market.state}>
                {market.state}
              </span>
              <a
                className={styles.textLink}
                href={explorerAddressUrl(market.curve)}
                target="_blank"
                rel="noreferrer"
              >
                Curve {formatAddress(market.curve)} ↗
              </a>
            </div>
            <h2 id="market-state">Live market state</h2>
            <p>
              Read-only values refresh every 15 seconds. A live-read failure
              never falls back to a tradeable status.
            </p>

            <div className={styles.progressTrack} aria-hidden="true">
              <div
                className={styles.progressFill}
                style={{
                  width: `${Math.min(
                    100,
                    Number(snapshot.progressBps ?? 0) / 100
                  )}%`,
                }}
              />
            </div>
            <div className={styles.progressLabels}>
              <span>Curve progress</span>
              <span>{formatBasisPoints(snapshot.progressBps)}</span>
            </div>

            <div className={styles.statGrid}>
              <Stat
                label="Spot price"
                value={formatSpotPriceX96(snapshot.spotPriceX96)}
              />
              <Stat
                label="Real reserve"
                value={`${formatTokenAmount(snapshot.reserves?.realLmlt)} LMLT`}
              />
              <Stat
                label="Volume"
                value={`${formatTokenAmount(
                  snapshot.reserves?.cumulativeVolumeLmlt
                )} LMLT`}
              />
              <Stat
                label="Inventory"
                value={`${formatTokenAmount(
                  snapshot.reserves?.saleInventory
                )} ${snapshot.tokenSymbol ?? market.symbol}`}
              />
              <Stat
                label="Curve fee"
                value={formatBasisPoints(snapshot.config?.totalFeeBps)}
              />
              <Stat
                label="Launched"
                value={formatTimestamp(snapshot.reserves?.launchedAt)}
              />
            </div>

            <dl className={styles.definitionList}>
              <div className={styles.definitionRow}>
                <dt>Artist token</dt>
                <dd>
                  <a
                    className={styles.textLink}
                    href={explorerAddressUrl(market.token)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {market.token} ↗
                  </a>
                </dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Opening batch</dt>
                <dd>{market.batch}</dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Configured LMLT</dt>
                <dd>{snapshot.config?.lmlt ?? 'Live read unavailable'}</dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Graduation</dt>
                <dd>
                  {market.state === 'graduated'
                    ? `Completed ${formatTimestamp(
                        snapshot.reserves?.graduatedAt
                      )}`
                    : 'No action exposed'}
                </dd>
              </div>
            </dl>
          </section>

          <section className={styles.tradeCard} aria-labelledby="trade-title">
            <h2 id="trade-title">Bonding curve</h2>
            <div
              className={styles.tabs}
              role="tablist"
              aria-label="Trade direction"
            >
              {(['buy', 'sell'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={side === value}
                  className={styles.tab}
                  data-active={side === value}
                  onClick={() => {
                    setSide(value);
                    trade.reset();
                  }}
                >
                  {value === 'buy'
                    ? `Buy ${market.symbol}`
                    : `Sell ${market.symbol}`}
                </button>
              ))}
            </div>

            <label className={styles.fieldLabel} htmlFor="artist-trade-amount">
              <span>You pay</span>
              <span>
                Balance:{' '}
                {formatTokenAmount(
                  side === 'buy' ? snapshot.lmltBalance : snapshot.artistBalance
                )}
              </span>
            </label>
            <div className={styles.inputWrap}>
              <input
                id="artist-trade-amount"
                inputMode="decimal"
                autoComplete="off"
                placeholder="0.00"
                value={amountText}
                disabled={!trade.permission.allowed}
                onChange={(event) => {
                  setAmountText(event.target.value);
                  trade.reset();
                }}
                aria-describedby="trade-block-reason"
              />
              <span className={styles.inputToken}>{inputSymbol}</span>
            </div>

            <div className={styles.quoteBox} aria-live="polite">
              <div className={styles.quoteRow}>
                <span>You receive</span>
                <strong>
                  {quote.isLoading
                    ? 'Quoting…'
                    : `${formatTokenAmount(
                        quote.quote?.amountOut
                      )} ${outputSymbol}`}
                </strong>
              </div>
              <div className={styles.quoteRow}>
                <span>Curve fee</span>
                <strong>{formatTokenAmount(quote.quote?.fee)} LMLT</strong>
              </div>
              <div className={styles.quoteRow}>
                <label htmlFor="trade-slippage">Max slippage</label>
                <select
                  id="trade-slippage"
                  value={slippageBps}
                  disabled={!trade.permission.allowed}
                  onChange={(event) =>
                    setSlippageBps(Number(event.target.value))
                  }
                >
                  <option value={25}>0.25%</option>
                  <option value={50}>0.50%</option>
                  <option value={100}>1.00%</option>
                </select>
              </div>
            </div>

            <button
              type="button"
              className={styles.primaryButton}
              disabled={buttonDisabled}
              onClick={trade.execute}
            >
              {transactionBusy
                ? 'Transaction in progress…'
                : 'Trading unavailable'}
            </button>
            <p className={styles.reason} id="trade-block-reason">
              {trade.permission.reason}
            </p>

            {trade.transaction.stage !== TRANSACTION_STAGE.IDLE ? (
              <div
                className={styles.transactionStatus}
                role="status"
                aria-live="polite"
              >
                <strong>{stageLabels[trade.transaction.stage]}</strong>
                {trade.transaction.error ? (
                  <p>{trade.transaction.error}</p>
                ) : null}
                {trade.transaction.approvalHash ? (
                  <a
                    className={styles.textLink}
                    href={explorerTransactionUrl(
                      trade.transaction.approvalHash as `0x${string}`
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Approval receipt ↗
                  </a>
                ) : null}
                {trade.transaction.tradeHash ? (
                  <a
                    className={styles.textLink}
                    href={explorerTransactionUrl(
                      trade.transaction.tradeHash as `0x${string}`
                    )}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Trade receipt ↗
                  </a>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
      </ProtocolPage>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
    </div>
  );
}
