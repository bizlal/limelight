import { useReadContracts } from 'wagmi';

import { linearCliffVestingVaultAbi } from '../contracts/generated';
import { formatAddress, formatTimestamp, formatTokenAmount } from '../format';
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

type ScheduleTuple = readonly [
  bigint,
  bigint,
  number,
  number,
  number,
  boolean,
  boolean
];

export function VestingPage() {
  const vault = {
    address: baseSepoliaRehearsal.teamVestingVault,
    abi: linearCliffVestingVaultAbi,
    chainId: baseSepoliaRehearsal.chainId,
  } as const;
  const query = useReadContracts({
    allowFailure: true,
    contracts: [
      { ...vault, functionName: 'beneficiary' },
      { ...vault, functionName: 'token' },
      { ...vault, functionName: 'releasable' },
      { ...vault, functionName: 'schedule' },
    ],
    query: { refetchInterval: 30_000, staleTime: 15_000 },
  });
  const schedule = readValue<ScheduleTuple>(query.data?.[3]);
  const allocation = schedule?.[0] ?? null;
  const released = schedule?.[1] ?? null;
  const vested =
    allocation != null && released != null
      ? allocation >= released
        ? allocation - released
        : 0n
      : null;

  return (
    <>
      <ProtocolHead
        title="Vesting & claims"
        description="Read-only Limelight Base Sepolia vesting rehearsal."
      />
      <ProtocolPage crumbs={[{ label: 'Vesting & claims' }]}>
        <header className={styles.hero}>
          <div className={styles.heroContent}>
            <span className={styles.eyebrow}>Vesting & claims</span>
            <h1>Schedules without implied entitlement.</h1>
            <p>
              Inspect the one team vesting vault recorded in the frozen Base
              Sepolia rehearsal. A connected wallet does not gain a claim merely
              because it can view this schedule.
            </p>
            <div className={styles.heroMeta}>
              <span>
                <strong>Vault</strong>{' '}
                {formatAddress(baseSepoliaRehearsal.teamVestingVault)}
              </span>
              <span>
                <strong>Claims</strong> Disabled
              </span>
              <span>
                <strong>Refresh</strong> 30 seconds
              </span>
            </div>
          </div>
        </header>

        <StatusNotice>
          The recorded vault is a testnet rehearsal. Release and claim writes
          are not exposed, and no unverified Merkle distributor or historical
          mainnet vesting address is treated as a current entitlement source.
        </StatusNotice>

        <section
          className={styles.detailsCard}
          aria-labelledby="vesting-schedule"
        >
          <div className={styles.inlineRow}>
            <span className={styles.statusPill}>Read only</span>
            <a
              className={styles.textLink}
              href={explorerAddressUrl(baseSepoliaRehearsal.teamVestingVault)}
              target="_blank"
              rel="noreferrer"
            >
              Vault on explorer ↗
            </a>
          </div>
          <h2 id="vesting-schedule">Rehearsal schedule</h2>
          <p>
            Values are read directly from the frozen LinearCliffVestingVault
            ABI. A failed live read is shown as unavailable, never as zero
            entitlement.
          </p>

          <div className={styles.statGrid}>
            <VestingStat
              label="Allocation"
              value={`${formatTokenAmount(allocation)} LMLT`}
            />
            <VestingStat
              label="Released"
              value={`${formatTokenAmount(released)} LMLT`}
            />
            <VestingStat
              label="Unreleased allocation"
              value={`${formatTokenAmount(vested)} LMLT`}
            />
            <VestingStat
              label="Releasable now"
              value={`${formatTokenAmount(
                readValue<bigint>(query.data?.[2])
              )} LMLT`}
            />
          </div>

          <dl className={styles.definitionList}>
            <div className={styles.definitionRow}>
              <dt>Beneficiary</dt>
              <dd>
                {readValue<string>(query.data?.[0]) ?? 'Live read unavailable'}
              </dd>
            </div>
            <div className={styles.definitionRow}>
              <dt>Token</dt>
              <dd>
                {readValue<string>(query.data?.[1]) ?? 'Live read unavailable'}
              </dd>
            </div>
            <div className={styles.definitionRow}>
              <dt>Start</dt>
              <dd>{formatTimestamp(schedule?.[2])}</dd>
            </div>
            <div className={styles.definitionRow}>
              <dt>Cliff</dt>
              <dd>{formatTimestamp(schedule?.[3])}</dd>
            </div>
            <div className={styles.definitionRow}>
              <dt>End</dt>
              <dd>{formatTimestamp(schedule?.[4])}</dd>
            </div>
            <div className={styles.definitionRow}>
              <dt>Revocation</dt>
              <dd>
                {schedule
                  ? `${schedule[5] ? 'Revocable' : 'Irrevocable'} · ${
                      schedule[6] ? 'revoked' : 'not revoked'
                    }`
                  : 'Live read unavailable'}
              </dd>
            </div>
          </dl>

          <button className={styles.primaryButton} type="button" disabled>
            Claims unavailable in rehearsal mode
          </button>
        </section>
      </ProtocolPage>
    </>
  );
}

function VestingStat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.statCard}>
      <span className={styles.statLabel}>{label}</span>
      <span className={styles.statValue}>{value}</span>
    </div>
  );
}
