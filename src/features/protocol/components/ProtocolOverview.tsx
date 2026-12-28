import Link from 'next/link';
import type { CSSProperties } from 'react';

import { formatAddress } from '../format';
import {
  baseSepoliaRehearsal,
  explorerAddressUrl,
  rehearsalArtistMarkets,
} from '../manifest';
import styles from '../styles/protocol.module.css';
import {
  AccentCard,
  ProtocolHead,
  ProtocolPage,
  SectionHeading,
  StatusNotice,
} from './ProtocolPrimitives';

const protocolCategories = [
  {
    number: '01',
    title: 'LMLT Genesis',
    description:
      'USDC enters the intended Genesis curve and returns LMLT. The complete flow is modeled, but no deployment is callable yet.',
    href: '/protocol/genesis',
    label: 'View Genesis boundary',
    accent: '#ec4899',
  },
  {
    number: '02',
    title: 'Artist markets',
    description:
      'Fans exchange LMLT for artist tokens on exact-input bonding curves. The current three markets are rehearsal-only and nontradeable.',
    href: '#artist-markets',
    label: 'Inspect rehearsal markets',
    accent: '#a855f7',
  },
  {
    number: '03',
    title: 'Artist authorization',
    description:
      'Identity, rights review, signed authorization, and owner binding precede any official market. Launch controls remain hidden.',
    href: '/protocol/artists',
    label: 'View authorization gate',
    accent: '#6366f1',
  },
  {
    number: '04',
    title: 'Vesting & claims',
    description:
      'Reviewed vesting schedules can be inspected without implying entitlement. No unverified claim distributor is exposed.',
    href: '/protocol/vesting',
    label: 'Inspect vesting',
    accent: '#14b8a6',
  },
  {
    number: '05',
    title: 'Governance',
    description:
      'A Base Sepolia governor is indexed for rehearsal transparency. Proposal, delegation, and voting writes remain unavailable.',
    href: '/protocol/governance',
    label: 'View governance boundary',
    accent: '#f59e0b',
  },
] as const;

export function ProtocolOverview() {
  return (
    <>
      <ProtocolHead
        title="Protocol"
        description="Read-only Limelight protocol rehearsal explorer and transaction safety boundary."
      />
      <ProtocolPage>
        <header className={styles.hero}>
          <div className={styles.heroContent}>
            <span className={styles.eyebrow}>Limelight protocol</span>
            <h1>Music markets, with the boundaries visible.</h1>
            <p>
              Explore the full reviewed protocol surface—from LMLT Genesis to
              artist markets, authorization, vesting, claims, and governance.
              Every unavailable capability stays visibly fail-closed.
            </p>
            <div className={styles.heroMeta}>
              <span>
                <strong>Chain</strong> Base Sepolia ·{' '}
                {baseSepoliaRehearsal.chainId}
              </span>
              <span>
                <strong>Freeze</strong> {baseSepoliaRehearsal.sourceSlug}
              </span>
              <span>
                <strong>Mode</strong> Read only
              </span>
            </div>
          </div>
        </header>

        <StatusNotice>
          This is the August 29 testnet rehearsal, not a canonical or production
          deployment. No protocol write can be enabled from environment
          variables alone, and none of the three demonstration markets is
          tradeable.
        </StatusNotice>

        <section className={styles.section} aria-labelledby="protocol-map">
          <SectionHeading
            title="Protocol map"
            description="Each surface names its reviewed source, live status, and the gate required before transactions can exist."
          />
          <div className={styles.grid} id="protocol-map">
            {protocolCategories.map((category) => (
              <AccentCard key={category.number} accent={category.accent}>
                <div className={styles.cardTop}>
                  <span className={styles.cardNumber}>{category.number}</span>
                  <span className={styles.statusPill}>Fail closed</span>
                </div>
                <h3>{category.title}</h3>
                <p>{category.description}</p>
                <Link className={styles.cardLink} href={category.href}>
                  {category.label} <span aria-hidden="true">→</span>
                </Link>
              </AccentCard>
            ))}
          </div>
        </section>

        <section
          className={styles.section}
          id="artist-markets"
          aria-labelledby="artist-markets-title"
        >
          <SectionHeading
            title="Artist market rehearsals"
            description="These immutable addresses are provided for auditability. Static manifest state and live contract reads both gate the interface."
            aside={
              <a
                className={styles.textLink}
                href={explorerAddressUrl(baseSepoliaRehearsal.factoryAddress)}
                target="_blank"
                rel="noreferrer"
              >
                Factory {formatAddress(baseSepoliaRehearsal.factoryAddress)} ↗
              </a>
            }
          />
          <div className={styles.marketGrid}>
            {rehearsalArtistMarkets.map((market) => (
              <AccentCard
                key={market.id}
                accent={market.accent}
                className={styles.marketCard}
              >
                <div className={styles.marketTop}>
                  <span
                    className={styles.marketIcon}
                    style={{ '--accent': market.accent } as CSSProperties}
                    aria-hidden="true"
                  >
                    {market.symbol.slice(0, 1)}
                  </span>
                  <span className={styles.statusPill} data-state={market.state}>
                    {market.state}
                  </span>
                </div>
                <h3>
                  {market.displayName} · ${market.symbol}
                </h3>
                <p>{market.description}</p>
                <Link
                  className={styles.cardLink}
                  href={`/artists/token/${market.token}`}
                >
                  View market <span aria-hidden="true">→</span>
                </Link>
              </AccentCard>
            ))}
          </div>
        </section>
      </ProtocolPage>
    </>
  );
}
