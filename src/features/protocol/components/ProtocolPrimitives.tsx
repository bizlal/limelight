import Head from 'next/head';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';

import { baseSepoliaRehearsal } from '../manifest';
import styles from '../styles/protocol.module.css';

export function ProtocolHead({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <Head>
      <title>{title} · Limelight</title>
      <meta name="description" content={description} />
      <meta name="robots" content="noindex, nofollow" />
    </Head>
  );
}

export function ProtocolPage({
  children,
  crumbs = [],
}: {
  children: ReactNode;
  crumbs?: readonly { label: string; href?: string }[];
}) {
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link href="/protocol">Protocol</Link>
          {crumbs.map((crumb) => (
            <span key={`${crumb.href ?? ''}-${crumb.label}`}>
              <span aria-hidden="true"> / </span>
              {crumb.href ? (
                <Link href={crumb.href}>{crumb.label}</Link>
              ) : (
                <span aria-current="page">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
        {children}
      </div>
    </div>
  );
}

export function StatusNotice({
  title = 'Rehearsal environment',
  children,
  tone = 'warning',
}: {
  title?: string;
  children: ReactNode;
  tone?: 'warning' | 'neutral';
}) {
  return (
    <div
      className={styles.notice}
      data-tone={tone === 'neutral' ? 'neutral' : undefined}
      role="status"
    >
      <span aria-hidden="true">{tone === 'warning' ? '⚠' : 'ⓘ'}</span>
      <div>
        <strong>{title}</strong>
        {children}
      </div>
    </div>
  );
}

export function SectionHeading({
  title,
  description,
  aside,
}: {
  title: string;
  description?: string;
  aside?: ReactNode;
}) {
  return (
    <div className={styles.sectionHeading}>
      <div>
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {aside}
    </div>
  );
}

export function ProvenanceList() {
  return (
    <dl className={styles.definitionList}>
      <div className={styles.definitionRow}>
        <dt>Network</dt>
        <dd>
          {baseSepoliaRehearsal.networkName} ({baseSepoliaRehearsal.chainId})
        </dd>
      </div>
      <div className={styles.definitionRow}>
        <dt>Source freeze</dt>
        <dd>{baseSepoliaRehearsal.sourceSlug}</dd>
      </div>
      <div className={styles.definitionRow}>
        <dt>Factory block</dt>
        <dd>{baseSepoliaRehearsal.factoryDeploymentBlock.toLocaleString()}</dd>
      </div>
      <div className={styles.definitionRow}>
        <dt>Manifest</dt>
        <dd>{baseSepoliaRehearsal.manifestSource}</dd>
      </div>
    </dl>
  );
}

export function AccentCard({
  children,
  accent = '#a855f7',
  className = styles.card,
}: {
  children: ReactNode;
  accent?: string;
  className?: string;
}) {
  return (
    <article
      className={className}
      style={{ '--accent': accent } as CSSProperties}
    >
      {children}
    </article>
  );
}
