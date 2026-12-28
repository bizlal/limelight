import { useAccount, useReadContracts } from 'wagmi';
import { zeroAddress, type Address } from 'viem';

import {
  artistBondingCurveAbi,
  erc20ReadWriteAbi,
} from '../contracts/generated';
import type { RehearsalArtistMarket } from '../manifest';
import { baseSepoliaRehearsal } from '../manifest';

interface CurveConfigSnapshot {
  artistId: `0x${string}`;
  authority: Address;
  lmlt: Address;
  artistToken: Address;
  artistRegistry: Address;
  launchBatch: Address;
  feeVault: Address;
  liquidityMigrator: Address;
  virtualLmlt: bigint;
  virtualArtist: bigint;
  saleInventory: bigint;
  liquidityInventory: bigint;
  totalFeeBps: number;
  minimumMarketAge: number;
}

interface CurveReservesSnapshot {
  realLmlt: bigint;
  saleInventory: bigint;
  cumulativeVolumeLmlt: bigint;
  launchedAt: number;
  graduatedAt: number;
  pausedUntil: number;
  status: number;
}

function successfulResult<T>(
  item:
    | { status: 'success'; result: unknown }
    | { status: 'failure' }
    | undefined
): T | null {
  return item?.status === 'success' ? (item.result as T) : null;
}

export function useArtistMarketSnapshot(market: RehearsalArtistMarket) {
  const { address, isConnected, chainId: walletChainId } = useAccount();
  const walletAddress = address ?? zeroAddress;
  const curve = {
    address: market.curve,
    abi: artistBondingCurveAbi,
    chainId: baseSepoliaRehearsal.chainId,
  } as const;
  const artistToken = {
    address: market.token,
    abi: erc20ReadWriteAbi,
    chainId: baseSepoliaRehearsal.chainId,
  } as const;
  const lmlt = {
    address: baseSepoliaRehearsal.lmltAddress,
    abi: erc20ReadWriteAbi,
    chainId: baseSepoliaRehearsal.chainId,
  } as const;

  const sharedQueryOptions = {
    refetchInterval: 15_000,
    staleTime: 8_000,
  } as const;
  const curveQuery = useReadContracts({
    allowFailure: true,
    contracts: [
      { ...curve, functionName: 'marketStatus' },
      { ...curve, functionName: 'progressBps' },
      { ...curve, functionName: 'spotPriceX96' },
      { ...curve, functionName: 'isGraduatable' },
      { ...curve, functionName: 'config' },
      { ...curve, functionName: 'reserves' },
    ],
    query: sharedQueryOptions,
  });
  const tokenQuery = useReadContracts({
    allowFailure: true,
    contracts: [
      { ...artistToken, functionName: 'name' },
      { ...artistToken, functionName: 'symbol' },
      { ...artistToken, functionName: 'decimals' },
      {
        ...artistToken,
        functionName: 'balanceOf',
        args: [walletAddress],
      },
      {
        ...artistToken,
        functionName: 'allowance',
        args: [walletAddress, market.curve],
      },
    ],
    query: sharedQueryOptions,
  });
  const lmltQuery = useReadContracts({
    allowFailure: true,
    contracts: [
      { ...lmlt, functionName: 'balanceOf', args: [walletAddress] },
      {
        ...lmlt,
        functionName: 'allowance',
        args: [walletAddress, market.curve],
      },
    ],
    query: { ...sharedQueryOptions, enabled: Boolean(address) },
  });

  const curveData = curveQuery.data;
  const tokenData = tokenQuery.data;
  const lmltData = lmltQuery.data;
  const rawConfig = successfulResult<CurveConfigSnapshot>(curveData?.[4]);
  const rawReserves = successfulResult<CurveReservesSnapshot>(curveData?.[5]);
  const config: CurveConfigSnapshot | null = rawConfig
    ? {
        ...rawConfig,
        totalFeeBps: Number(rawConfig.totalFeeBps),
        minimumMarketAge: Number(rawConfig.minimumMarketAge),
      }
    : null;
  const reserves: CurveReservesSnapshot | null = rawReserves
    ? {
        ...rawReserves,
        launchedAt: Number(rawReserves.launchedAt),
        graduatedAt: Number(rawReserves.graduatedAt),
        pausedUntil: Number(rawReserves.pausedUntil),
        status: Number(rawReserves.status),
      }
    : null;

  return {
    address,
    isConnected,
    walletChainId,
    liveStatus: successfulResult<number>(curveData?.[0]),
    progressBps: successfulResult<number>(curveData?.[1]),
    spotPriceX96: successfulResult<bigint>(curveData?.[2]),
    isGraduatable: successfulResult<boolean>(curveData?.[3]),
    config,
    reserves,
    tokenName: successfulResult<string>(tokenData?.[0]),
    tokenSymbol: successfulResult<string>(tokenData?.[1]),
    tokenDecimals: successfulResult<number>(tokenData?.[2]) ?? 18,
    artistBalance: address ? successfulResult<bigint>(tokenData?.[3]) : null,
    artistAllowance: address ? successfulResult<bigint>(tokenData?.[4]) : null,
    lmltBalance: address ? successfulResult<bigint>(lmltData?.[0]) : null,
    lmltAllowance: address ? successfulResult<bigint>(lmltData?.[1]) : null,
    isLoading:
      curveQuery.isLoading || tokenQuery.isLoading || lmltQuery.isLoading,
    isFetching:
      curveQuery.isFetching || tokenQuery.isFetching || lmltQuery.isFetching,
    hasLiveData: curveData?.some((item) => item.status === 'success') ?? false,
    error: curveQuery.error ?? tokenQuery.error ?? lmltQuery.error,
    refetch: async () =>
      Promise.all([
        curveQuery.refetch(),
        tokenQuery.refetch(),
        ...(address ? [lmltQuery.refetch()] : []),
      ]),
  };
}

export type ArtistMarketSnapshot = ReturnType<typeof useArtistMarketSnapshot>;
