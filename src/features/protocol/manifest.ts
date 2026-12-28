import type { Address } from 'viem';

export type RehearsalMarketState = 'graduated' | 'halted' | 'cancelled';

export interface RehearsalArtistMarket {
  id: 'lumen' | 'rio' | 'zed';
  displayName: string;
  symbol: 'LUMEN' | 'RIO' | 'ZED';
  description: string;
  token: Address;
  curve: Address;
  batch: Address;
  state: RehearsalMarketState;
  stateDetail: string;
  accent: string;
  transactionsEnabled: false;
  pool?: Address;
  positionId?: number;
  graduationBlock?: number;
}

export const baseSepoliaRehearsal = Object.freeze({
  network: 'base-sepolia',
  networkName: 'Base Sepolia',
  chainId: 84_532,
  status: 'testnet rehearsal — not a canonical deployment',
  deployedAt: '2026-08-29',
  firstBlock: 46_137_991,
  lastBlock: 46_138_059,
  explorerUrl: 'https://sepolia.basescan.org',
  rpcUrl: 'https://sepolia.base.org',
  lmltAddress: '0x4224218ed9b1A156f6B449f9ADCEe10729DeFeD4' as Address,
  factoryAddress: '0xf78bF2427011AFfAe64139505179e1C4d5c2FaFa' as Address,
  artistRegistryAddress:
    '0xaB54F35F7fBb3E2Ce02bCe1Bd947248A571d112a' as Address,
  governorAddress: '0x8dBF6680cB94476e8eEe6D14663269d6Bd1C2D02' as Address,
  originalFactoryAddress:
    '0xFC0ba8035Fe2Acf858D474f878588C1e7df06019' as Address,
  factoryMinimumMarketAgeSeconds: 900,
  factoryDeploymentBlock: 46_140_407,
  sourceSlug: 'base-sepolia-limelight-v1-f2',
  usdcAddress: '0x036CbD53842c5426634e7929541eC2318f3dCF7e' as Address,
  teamVestingVault: '0xc68089FC211e0aeB0d3362df234cbdd57413AC19' as Address,
  canonical: false,
  transactionsEnabled: false,
  abiVersion: 'limelight-v1',
  environment: 'base-sepolia-rehearsal',
  runtimeCodeHashes: null,
  manifestSha256:
    '014ba3b911c3f0231e722b9a2745ae3993fec9f39c611bf38da4e6180b566993',
  manifestSource:
    'protocol/deployments/base-sepolia.json at 1626a8685cdfc6fec0680be501050fd6bc78c095',
});

export const rehearsalArtistMarkets: readonly RehearsalArtistMarket[] = [
  {
    id: 'lumen',
    displayName: 'Lumen',
    symbol: 'LUMEN',
    description:
      'The completed graduation rehearsal used to verify the curve-to-pool transition.',
    token: '0xfCA55980288D26af4aAF14464cC2e021A6776345',
    curve: '0x709983D678912d65de5b9a634F88E6D59fa98a9a',
    batch: '0xDF055B962Add6C564B5A407472662C759a81F6e5',
    state: 'graduated',
    stateDetail: 'Graduated at Base Sepolia block 46,141,877.',
    accent: '#d946ef',
    transactionsEnabled: false,
    pool: '0xdfceb3690364f95dc3db2a309252ec84a2cc9c35',
    positionId: 81_979,
    graduationBlock: 46_141_877,
  },
  {
    id: 'rio',
    displayName: 'Rio',
    symbol: 'RIO',
    description:
      'The pause-path rehearsal demonstrates that emergency controls fail closed.',
    token: '0x1F8302e517b0ce4012ce532e091E9eF27737c14E',
    curve: '0x99a3F50c852C94777c077029E2381C8eD4B92170',
    batch: '0x97564186D2EC9e27deBb1a3189fD4e1BC34042BE',
    state: 'halted',
    stateDetail: 'Halted after one rehearsal trade; all trading is paused.',
    accent: '#fb7185',
    transactionsEnabled: false,
  },
  {
    id: 'zed',
    displayName: 'Zed',
    symbol: 'ZED',
    description:
      'The cancellation rehearsal proves that an unopened market cannot leak exposure.',
    token: '0xcA47AA3a86A12dc9Be080c31ddeE73E186Ddc6ee',
    curve: '0x32C9563564609FbC3d9f2EF5B42553B48C4E8084',
    batch: '0xDf3E7BFE49fE268531Cb405b10698686A724e921',
    state: 'cancelled',
    stateDetail: 'Cancelled before active curve trading.',
    accent: '#818cf8',
    transactionsEnabled: false,
  },
] as const;

export function resolveRehearsalMarket(
  address: string | string[] | undefined
): RehearsalArtistMarket | null {
  const candidate = Array.isArray(address) ? address[0] : address;
  if (!candidate) return null;
  const normalized = candidate.toLowerCase();

  return (
    rehearsalArtistMarkets.find(
      (market) =>
        market.token.toLowerCase() === normalized ||
        market.curve.toLowerCase() === normalized
    ) ?? null
  );
}

export function explorerAddressUrl(address: Address): string {
  return `${baseSepoliaRehearsal.explorerUrl}/address/${address}`;
}

export function explorerTransactionUrl(hash: `0x${string}`): string {
  return `${baseSepoliaRehearsal.explorerUrl}/tx/${hash}`;
}

export const genesisDeployment = Object.freeze({
  status: 'not-deployed' as const,
  network: null,
  chainId: null,
  curveAddress: null,
  usdcAddress: null,
  lmltAddress: null,
  abiManifest: null,
  transactionsEnabled: false,
  reason:
    'No reviewed Genesis deployment manifest, curve address, or bytecode-bound ABI exists yet.',
});
