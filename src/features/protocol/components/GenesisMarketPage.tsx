import Link from 'next/link';

import { genesisRuntime } from '../config';
import { intendedGenesisSource } from '../contracts/generated';
import styles from '../styles/protocol.module.css';
import {
  AccentCard,
  ProtocolHead,
  ProtocolPage,
  SectionHeading,
  StatusNotice,
} from './ProtocolPrimitives';

const purchaseFlow = [
  {
    number: '01',
    title: 'Quote exact USDC in',
    copy: 'Read quoteBuyExactIn using 6-decimal USDC and display LMLT out, fee layers, gross used, and any partial-fill refund.',
  },
  {
    number: '02',
    title: 'Approve exactly what is needed',
    copy: 'Verify balance and allowance, simulate an exact USDC approval, confirm its receipt, and re-read the resulting allowance.',
  },
  {
    number: '03',
    title: 'Requote and simulate',
    copy: 'Refresh lifecycle, reserves, quote, slippage minimum, recipient, deadline, target bytecode, and every deployment back-reference.',
  },
  {
    number: '04',
    title: 'Confirm and reconcile',
    copy: 'Submit the simulated request, wait for a successful receipt, decode GenesisTrade, then refresh balances and reserve accounting.',
  },
] as const;

export function GenesisMarketPage() {
  return (
    <>
      <ProtocolHead
        title="LMLT Genesis"
        description="Intended USDC to LMLT Genesis bonding-curve purchase flow, held fail-closed until deployment validation."
      />
      <ProtocolPage crumbs={[{ label: 'LMLT Genesis' }]}>
        <header className={styles.hero}>
          <div className={styles.heroContent}>
            <span className={styles.eyebrow}>LMLT Genesis curve</span>
            <h1>Purchase LMLT with USDC.</h1>
            <p>
              The complete bonding-curve purchase model is ready for a reviewed
              Genesis deployment. Today there is no contract address, ABI
              manifest, or runtime hash to call—so approval, quote, and purchase
              controls stay unavailable.
            </p>
            <div className={styles.heroMeta}>
              <span>
                <strong>Status</strong> Not deployed
              </span>
              <span>
                <strong>Input</strong> USDC · 6 decimals
              </span>
              <span>
                <strong>Output</strong> LMLT · 18 decimals
              </span>
            </div>
          </div>
        </header>

        <StatusNotice title="Not deployed">
          {genesisRuntime.reason} A public feature flag cannot supply or bless a
          missing address. Mainnet deployment is also disabled in the reviewed
          contract source.
        </StatusNotice>

        <div className={styles.marketLayout}>
          <section
            className={styles.detailsCard}
            aria-labelledby="genesis-model"
          >
            <span className={styles.statusPill}>Intended interface only</span>
            <h2 id="genesis-model">Reviewed purchase model</h2>
            <p>
              This interface documents the intended LMLT lifecycle without
              claiming a live sale, price, inventory, allocation, or
              entitlement.
            </p>
            <dl className={styles.definitionList}>
              <div className={styles.definitionRow}>
                <dt>Buy</dt>
                <dd>
                  buyExactIn(grossUsdcIn, minimumLmltOut, recipient, deadline)
                </dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Sell</dt>
                <dd>sellExactIn(lmltIn, minUsdcOut, recipient, deadline)</dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Lifecycle reads</dt>
                <dd>
                  Active, graduation-ready, graduating, unwind-only, graduated
                </dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Source status</dt>
                <dd>{intendedGenesisSource.status}</dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Deployment manifest</dt>
                <dd>None</dd>
              </div>
            </dl>
          </section>

          <section
            className={styles.tradeCard}
            aria-labelledby="genesis-purchase"
          >
            <h2 id="genesis-purchase">Buy LMLT</h2>
            <label className={styles.fieldLabel} htmlFor="genesis-usdc-input">
              <span>You pay</span>
              <span>Balance: —</span>
            </label>
            <div className={styles.inputWrap}>
              <input
                id="genesis-usdc-input"
                inputMode="decimal"
                placeholder="0.00"
                disabled
                aria-describedby="genesis-disabled-reason"
              />
              <span className={styles.inputToken}>USDC</span>
            </div>
            <div className={styles.quoteBox}>
              <div className={styles.quoteRow}>
                <span>You receive</span>
                <strong>— LMLT</strong>
              </div>
              <div className={styles.quoteRow}>
                <span>Base fee</span>
                <strong>—</strong>
              </div>
              <div className={styles.quoteRow}>
                <span>Bootstrap surcharge</span>
                <strong>—</strong>
              </div>
              <div className={styles.quoteRow}>
                <span>Refund</span>
                <strong>— USDC</strong>
              </div>
            </div>
            <button className={styles.primaryButton} type="button" disabled>
              Genesis not deployed
            </button>
            <p className={styles.reason} id="genesis-disabled-reason">
              Quote, approval, and purchase remain disabled until an
              independently reviewed manifest binds chain, addresses, deployment
              block, ABI, and runtime hashes.
            </p>
          </section>
        </div>

        <section
          className={styles.section}
          aria-labelledby="safe-purchase-flow"
        >
          <SectionHeading
            title="Safe transaction flow"
            description="The intended path never jumps from an amount field straight to a wallet prompt."
          />
          <div className={styles.grid} id="safe-purchase-flow">
            {purchaseFlow.map((step) => (
              <AccentCard key={step.number} accent="#ec4899">
                <span className={styles.cardNumber}>{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </AccentCard>
            ))}
          </div>
        </section>

        <Link className={styles.cardLink} href="/protocol">
          Back to protocol map <span aria-hidden="true">→</span>
        </Link>
      </ProtocolPage>
    </>
  );
}
