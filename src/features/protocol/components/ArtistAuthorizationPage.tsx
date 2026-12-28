import { baseSepoliaRehearsal, explorerAddressUrl } from '../manifest';
import { formatAddress } from '../format';
import styles from '../styles/protocol.module.css';
import {
  AccentCard,
  ProtocolHead,
  ProtocolPage,
  SectionHeading,
  StatusNotice,
} from './ProtocolPrimitives';

const gates = [
  {
    number: '01',
    title: 'Identity and ownership',
    copy: 'The authenticated artist account and controller wallet are separate identities. A wallet connection alone cannot claim an artist.',
  },
  {
    number: '02',
    title: 'Rights and disclosure review',
    copy: 'Current human review, music rights, disclosures, and revocation status must be server-derived before token capability exists.',
  },
  {
    number: '03',
    title: 'Bound authorization',
    copy: 'A time-bounded signed authorization commits to artist, controller, payout address, factory generation, metadata, and economic terms.',
  },
  {
    number: '04',
    title: 'Official registration',
    copy: 'The registry and factory must agree on the artist ID and official market addresses. No browser-supplied owner field is trusted.',
  },
] as const;

export function ArtistAuthorizationPage() {
  return (
    <>
      <ProtocolHead
        title="Artist authorization"
        description="Read-only artist registration and market authorization gates."
      />
      <ProtocolPage crumbs={[{ label: 'Artist authorization' }]}>
        <header className={styles.hero}>
          <div className={styles.heroContent}>
            <span className={styles.eyebrow}>Artist registry</span>
            <h1>Verified before market-ready.</h1>
            <p>
              Artist identity, rights, owner authorization, payout binding, and
              economic terms are separate checks. The site exposes the reviewed
              registry for transparency without exposing launch or graduation
              controls.
            </p>
            <div className={styles.heroMeta}>
              <span>
                <strong>Registry</strong>{' '}
                {formatAddress(baseSepoliaRehearsal.artistRegistryAddress)}
              </span>
              <span>
                <strong>Network</strong> Base Sepolia rehearsal
              </span>
              <span>
                <strong>Launch</strong> Disabled
              </span>
            </div>
          </div>
        </header>

        <StatusNotice>
          The rehearsal deployer stands in for production governance, signers,
          adjudicators, and attesters. This is not production verification and
          does not establish an artist&apos;s current token eligibility.
        </StatusNotice>

        <section
          className={styles.section}
          aria-labelledby="authorization-gates"
        >
          <SectionHeading
            title="Authorization gates"
            description="All gates must be current and revocable; historical reputation cannot silently become financial capability."
            aside={
              <a
                className={styles.textLink}
                href={explorerAddressUrl(
                  baseSepoliaRehearsal.artistRegistryAddress
                )}
                target="_blank"
                rel="noreferrer"
              >
                Registry on explorer ↗
              </a>
            }
          />
          <div className={styles.grid} id="authorization-gates">
            {gates.map((gate) => (
              <AccentCard key={gate.number} accent="#6366f1">
                <span className={styles.cardNumber}>{gate.number}</span>
                <h3>{gate.title}</h3>
                <p>{gate.copy}</p>
              </AccentCard>
            ))}
          </div>
        </section>

        <section className={styles.section}>
          <div className={styles.detailsCard}>
            <span className={styles.statusPill}>No launch controls</span>
            <h2>What is intentionally unavailable</h2>
            <dl className={styles.definitionList}>
              <div className={styles.definitionRow}>
                <dt>Create market</dt>
                <dd>
                  Hidden; market launch feature flag is independently false.
                </dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Graduation</dt>
                <dd>Hidden; graduation feature flag is independently false.</dd>
              </div>
              <div className={styles.definitionRow}>
                <dt>Browser authorization</dt>
                <dd>
                  Never accepted as proof of ownership, rights, or eligibility.
                </dd>
              </div>
            </dl>
          </div>
        </section>
      </ProtocolPage>
    </>
  );
}
