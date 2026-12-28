import { getAddress, keccak256, type Address, type Hex } from 'viem';

import {
  artistBondingCurveAbi,
  artistMarketFactoryAbi,
} from '../contracts/generated';
import { baseSepoliaRehearsal, type RehearsalArtistMarket } from '../manifest';

export interface ExpectedRuntimeHashes {
  factory: Hex;
  curve: Hex;
  artistToken: Hex;
}

export interface ArtistMarketVerification {
  verified: boolean;
  liveStatus: number | null;
  failures: readonly string[];
  observedRuntimeHashes: {
    factory: Hex | null;
    curve: Hex | null;
    artistToken: Hex | null;
  };
}

interface VerificationClient {
  chain?: { id: number };
  // eslint-disable-next-line no-unused-vars
  getBytecode(input: { address: Address }): Promise<Hex | undefined>;
  // eslint-disable-next-line no-unused-vars
  readContract(input: Record<string, unknown>): Promise<unknown>;
}

function addressesMatch(actual: Address, expected: Address): boolean {
  return getAddress(actual) === getAddress(expected);
}

function runtimeHash(bytecode: Hex | undefined): Hex | null {
  return bytecode && bytecode !== '0x' ? keccak256(bytecode) : null;
}

/**
 * Revalidates every binding used by a trade immediately before simulation.
 * Runtime hashes are mandatory for writes. The f2 rehearsal manifest does not
 * contain reviewed hashes, so verification intentionally cannot pass today.
 */
export async function verifyArtistMarketTarget(
  clientInput: unknown,
  market: RehearsalArtistMarket,
  expectedRuntimeHashes: ExpectedRuntimeHashes | null
): Promise<ArtistMarketVerification> {
  // The app currently resolves Wagmi and Viem through separate package paths.
  // Narrowing to the exact read-only surface avoids coupling this verifier to
  // either client's unrelated transaction serialization types.
  const client = clientInput as VerificationClient;
  const failures: string[] = [];
  if (client.chain?.id !== baseSepoliaRehearsal.chainId) {
    failures.push('public-client-chain-mismatch');
  }

  const results = await Promise.all([
    client.getBytecode({ address: baseSepoliaRehearsal.factoryAddress }),
    client.getBytecode({ address: market.curve }),
    client.getBytecode({ address: market.token }),
    client.readContract({
      address: baseSepoliaRehearsal.factoryAddress,
      abi: artistMarketFactoryAbi,
      functionName: 'isOfficialMarket',
      args: [market.curve],
    }),
    client.readContract({
      address: market.curve,
      abi: artistBondingCurveAbi,
      functionName: 'factory',
    }),
    client.readContract({
      address: market.curve,
      abi: artistBondingCurveAbi,
      functionName: 'config',
    }),
    client.readContract({
      address: market.curve,
      abi: artistBondingCurveAbi,
      functionName: 'marketStatus',
    }),
    client.readContract({
      address: baseSepoliaRehearsal.factoryAddress,
      abi: artistMarketFactoryAbi,
      functionName: 'lmlt',
    }),
    client.readContract({
      address: baseSepoliaRehearsal.factoryAddress,
      abi: artistMarketFactoryAbi,
      functionName: 'registry',
    }),
  ]);
  const [
    factoryCode,
    curveCode,
    tokenCode,
    isOfficial,
    curveFactory,
    curveConfig,
    liveStatus,
    factoryLmlt,
    factoryRegistry,
  ] = results as [
    Hex | undefined,
    Hex | undefined,
    Hex | undefined,
    boolean,
    Address,
    { lmlt: Address; artistToken: Address; artistRegistry: Address },
    number,
    Address,
    Address
  ];

  const observedRuntimeHashes = {
    factory: runtimeHash(factoryCode),
    curve: runtimeHash(curveCode),
    artistToken: runtimeHash(tokenCode),
  };

  if (!expectedRuntimeHashes) {
    failures.push('reviewed-runtime-hashes-unavailable');
  } else {
    for (const key of ['factory', 'curve', 'artistToken'] as const) {
      if (observedRuntimeHashes[key] !== expectedRuntimeHashes[key]) {
        failures.push(`${key}-runtime-hash-mismatch`);
      }
    }
  }
  if (!isOfficial) failures.push('factory-does-not-recognize-market');
  if (!addressesMatch(curveFactory, baseSepoliaRehearsal.factoryAddress)) {
    failures.push('curve-factory-backref-mismatch');
  }

  const configLmlt = curveConfig.lmlt;
  const configArtistToken = curveConfig.artistToken;
  const configRegistry = curveConfig.artistRegistry;
  if (!addressesMatch(configLmlt, baseSepoliaRehearsal.lmltAddress)) {
    failures.push('curve-lmlt-backref-mismatch');
  }
  if (!addressesMatch(configArtistToken, market.token)) {
    failures.push('curve-token-backref-mismatch');
  }
  if (
    !addressesMatch(configRegistry, baseSepoliaRehearsal.artistRegistryAddress)
  ) {
    failures.push('curve-registry-backref-mismatch');
  }
  if (!addressesMatch(factoryLmlt, baseSepoliaRehearsal.lmltAddress)) {
    failures.push('factory-lmlt-backref-mismatch');
  }
  if (
    !addressesMatch(factoryRegistry, baseSepoliaRehearsal.artistRegistryAddress)
  ) {
    failures.push('factory-registry-backref-mismatch');
  }

  return {
    verified: failures.length === 0,
    liveStatus: Number(liveStatus),
    failures: Object.freeze(failures),
    observedRuntimeHashes,
  };
}
