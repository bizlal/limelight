import { useReadContracts } from 'wagmi';

import { limelightGovernorReadAbi } from '../contracts/generated';
import { formatAddress, formatTokenAmount } from '../format';
import { baseSepoliaRehearsal, explorerAddressUrl } from '../manifest';
import styles from '../styles/protocol.module.css';
import { ProtocolHead, ProtocolPage, StatusNotice } from './ProtocolPrimitives';

function readValue<T>(
  result:
    | { status: 'success'; result: unknown }
    | { status: 'failure' }
    | undefined
): T | null {
  return result?.status === 'success' ? (result.result as T) : null;
}

export function GovernancePage() {
  const governor = {
    address: baseSepoliaRehearsal.governorAddress,
    abi: limelightGovernorReadAbi,
    chainId: baseSepoliaRehearsal.chainId,
  } as const;
  const query = useReadContracts({
    allowFailure: true,
    contracts: [
      { ...governor, functionName: 'name' },
      { ...governor, functionName: 'proposalThreshold' },
      { ...governor, functionName: 'quorumNumerator' },
      { ...governor, functionName: 'votingDelay' },
      { ...governor, functionName: 'votingPeriod' },
      { ...governor, functionName: 'token' },
      { ...governor, functionName: 'timelock' },
    ],
    query: { staleTime: 30_000 },
  });
  const data = query.data;

  return (
    <>
      <ProtocolHead
        title="Governance"
        description="Read-only Base Sepolia Limelight governance rehearsal."
      />
      <ProtocolPage crumbs={[{ label: 'Governance' }]}>
        <header className={styles.hero}>
          <div className={styles.heroContent}>
            <span className={styles.eyebrow}>Governance rehearsal</span>
            <h1>{readValue<string>(data?.[0]) ?? 'Limelight Governor'}</h1>
            <p>
              Inspect the reviewed rehearsal governor and its live parameters.
              Proposal creation, delegation, voting, queueing, execution, and
              admin changes remain unavailable from this site.
            </p>
            <div className={styles.heroMeta}>
              <span>
                <strong>Governor</strong>{' '}
                {formatAddress(baseSepoliaRehearsal.governorAddress)}
              </span>
              <span>
                <strong>Mode</strong> Read only
              </span>
            </div>
          </div>
        </header>

        <StatusNotice>
          The rehearsal deployer retains roles that require independent
          production governance. Values shown here are testnet observations, not
          a live token governance invitation.
        </StatusNotice>

        <section
          className={styles.detailsCard}
          aria-labelledby="governor-state"
        >
          <div className={styles.inlineRow}>
            <span className={styles.statusPill}>Writes disabled</span>
            <a
              className={styles.textLink}
              href={explorerAddressUrl(baseSepoliaRehearsal.governorAddress)}
              target="_blank"
              rel="noreferrer"
            >
              Governor on explorer ↗
            </a>
          </div>
          <h2 id="governor-state">Live rehearsal parameters</h2>
          <div className={styles.statGrid}>
            <GovernanceStat
              label="Proposal threshold"
              value={`${formatTokenAmount(
                readValue<bigint>(data?.[1])
              )} LMLT votes`}
            />
            <GovernanceStat
              label="Quorum numerator"
              value={readValue<bigint>(data?.[2])?.toString() ?? '—'}
            />
            <GovernanceStat
              label="Voting delay"
              value={`${
                readValue<bigint>(data?.[3])?.toString() ?? '—'
              } seconds`}
            />
            <GovernanceStat
              label="Voting period"
              value={`${
                readValue<bigint>(data?.[4])?.toString() ?? '—'
              } seconds`}
            />
          </div>
          <dl className={styles.definitionList}>
            <div className={styles.definitionRow}>
              <dt>Voting token</dt>
              <dd>{readValue<string>(data?.[5]) ?? 'Live read unavailable'}</dd>
            </div>
            <div className={styles.definitionRow}>
              <dt>Timelock</dt>
              <dd>{readValue<string>(data?.[6]) ?? 'Live read unavailable'}</dd>
            </div>
            <div className={styles.definitionRow}>
              <dt>Transaction controls</dt>
              <dd>Not rendered</dd>
            </div>
          </dl>
        </section>
      </ProtocolPage>
    </>
  );
}

function GovernanceStat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
    </div>
  );
}
