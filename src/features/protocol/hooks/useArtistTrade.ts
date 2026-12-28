import { useCallback, useMemo, useReducer } from 'react';
import {
  useAccount,
  usePublicClient,
  useReadContract,
  useWalletClient,
} from 'wagmi';
import {
  decodeEventLog,
  parseUnits,
  WaitForTransactionReceiptTimeoutError,
  type Address,
  type Hash,
  type TransactionReceipt,
} from 'viem';

import { protocolRuntime } from '../config';
import {
  artistBondingCurveAbi,
  erc20ReadWriteAbi,
} from '../contracts/generated';
import {
  buildTradeDeadline,
  getTradePermission,
  initialTransactionState,
  MARKET_STATUS,
  minimumOutputForSlippage,
  transactionReducer,
  type TradeSide,
} from '../core/protocol-core.cjs';
import { safeErrorMessage } from '../format';
import type { RehearsalArtistMarket } from '../manifest';
import { baseSepoliaRehearsal } from '../manifest';
import { verifyArtistMarketTarget } from '../core/verifyArtistMarket';

interface ArtistQuote {
  amountIn: bigint;
  amountOut: bigint;
  fee: bigint;
  grossUsed: bigint;
  refund: bigint;
}

type ArtistPublicClient = NonNullable<ReturnType<typeof usePublicClient>>;

function parseTradeAmount(value: string): bigint | null {
  if (!/^\d+(?:\.\d{0,18})?$/.test(value.trim())) return null;
  try {
    const amount = parseUnits(value, 18);
    return amount > 0n ? amount : null;
  } catch {
    return null;
  }
}

function sideIsReadable(side: TradeSide, liveStatus: number | null): boolean {
  if (side === 'buy') return liveStatus === MARKET_STATUS.CURVE_ACTIVE;
  return (
    liveStatus === MARKET_STATUS.CURVE_ACTIVE ||
    liveStatus === MARKET_STATUS.BUYS_PAUSED
  );
}

export function useArtistQuote(input: {
  market: RehearsalArtistMarket;
  side: TradeSide;
  amountText: string;
  liveStatus: number | null;
}) {
  const amountIn = useMemo(
    () => parseTradeAmount(input.amountText),
    [input.amountText]
  );
  const functionName =
    input.side === 'buy' ? 'quoteBuyExactIn' : 'quoteSellExactIn';
  const quote = useReadContract({
    address: input.market.curve,
    abi: artistBondingCurveAbi,
    chainId: baseSepoliaRehearsal.chainId,
    functionName,
    args: [amountIn ?? 0n],
    query: {
      enabled: amountIn != null && sideIsReadable(input.side, input.liveStatus),
      staleTime: 5_000,
    },
  });

  const data = quote.data as readonly bigint[] | undefined;
  const parsedQuote: ArtistQuote | null = data
    ? input.side === 'buy'
      ? {
          amountIn: amountIn ?? 0n,
          amountOut: data[0] ?? 0n,
          fee: data[1] ?? 0n,
          grossUsed: data[2] ?? 0n,
          refund: data[3] ?? 0n,
        }
      : {
          amountIn: amountIn ?? 0n,
          amountOut: data[0] ?? 0n,
          fee: data[1] ?? 0n,
          grossUsed: amountIn ?? 0n,
          refund: 0n,
        }
    : null;

  return {
    amountIn,
    quote: parsedQuote,
    isLoading: quote.isLoading || quote.isFetching,
    error: quote.error,
    refetch: quote.refetch,
  };
}

interface ExecuteArtistTradeInput {
  market: RehearsalArtistMarket;
  side: TradeSide;
  amountIn: bigint | null;
  liveStatus: number | null;
  slippageBps: number;
  reconcile: () => Promise<unknown>;
}

export function useArtistTradeExecution(input: ExecuteArtistTradeInput) {
  const { address, isConnected, chainId: walletChainId } = useAccount();
  const publicClient = usePublicClient({
    chainId: baseSepoliaRehearsal.chainId,
  });
  const { data: walletClient } = useWalletClient({
    chainId: baseSepoliaRehearsal.chainId,
  });
  const [transaction, dispatch] = useReducer(
    transactionReducer,
    undefined,
    initialTransactionState
  );

  const permission = getTradePermission({
    side: input.side,
    liveStatus: input.liveStatus,
    staticState: input.market.state,
    writesEnabled:
      protocolRuntime.artistTradingEnabled && input.market.transactionsEnabled,
    walletConnected: isConnected,
  });

  const execute = useCallback(async () => {
    dispatch({ type: 'CHECK' });
    try {
      if (!permission.allowed)
        throw new Error(permission.reason ?? 'Trade blocked');
      if (
        !address ||
        !publicClient ||
        !walletClient ||
        input.amountIn == null
      ) {
        throw new Error('Enter a valid amount and connect a wallet.');
      }
      if (walletChainId !== baseSepoliaRehearsal.chainId) {
        throw new Error('Switch your wallet to Base Sepolia before trading.');
      }
      if (
        !protocolRuntime.provenanceMatches ||
        !protocolRuntime.artistTradingEnabled ||
        !input.market.transactionsEnabled
      ) {
        throw new Error(
          'Deployment provenance is not approved for transactions.'
        );
      }

      assertWalletStillMatches(walletClient, address);
      let target = await verifyArtistMarketTarget(
        publicClient,
        input.market,
        baseSepoliaRehearsal.runtimeCodeHashes
      );
      requireVerifiedTarget(target);
      requireFreshStatus(input.side, target.liveStatus, input.market.state);

      const inputToken: Address =
        input.side === 'buy'
          ? baseSepoliaRehearsal.lmltAddress
          : input.market.token;

      dispatch({ type: 'QUOTE' });
      let quote = await readFreshQuote(
        publicClient,
        input.market.curve,
        input.side,
        input.amountIn
      );

      const allowance = await publicClient.readContract({
        address: inputToken,
        abi: erc20ReadWriteAbi,
        functionName: 'allowance',
        args: [address, input.market.curve],
      });

      if (allowance < input.amountIn) {
        dispatch({ type: 'REQUEST_APPROVAL' });
        const approvalSimulation = await publicClient.simulateContract({
          account: address,
          address: inputToken,
          abi: erc20ReadWriteAbi,
          functionName: 'approve',
          args: [input.market.curve, input.amountIn],
        });
        assertWalletStillMatches(walletClient, address);
        const approvalHash = await walletClient.writeContract(
          approvalSimulation.request
        );
        dispatch({ type: 'APPROVAL_SUBMITTED', hash: approvalHash });
        await requireSuccessfulReceipt(publicClient, approvalHash);

        const refreshedAllowance = await publicClient.readContract({
          address: inputToken,
          abi: erc20ReadWriteAbi,
          functionName: 'allowance',
          args: [address, input.market.curve],
        });
        if (refreshedAllowance < input.amountIn) {
          throw new Error(
            'The confirmed approval is lower than the requested trade.'
          );
        }

        dispatch({ type: 'REQUOTE' });
        target = await verifyArtistMarketTarget(
          publicClient,
          input.market,
          baseSepoliaRehearsal.runtimeCodeHashes
        );
        requireVerifiedTarget(target);
        requireFreshStatus(input.side, target.liveStatus, input.market.state);
        quote = await readFreshQuote(
          publicClient,
          input.market.curve,
          input.side,
          input.amountIn
        );
      }

      const minimumOutput = minimumOutputForSlippage(
        quote.amountOut,
        input.slippageBps
      );
      const deadline = Number(buildTradeDeadline(Date.now(), 600));

      target = await verifyArtistMarketTarget(
        publicClient,
        input.market,
        baseSepoliaRehearsal.runtimeCodeHashes
      );
      requireVerifiedTarget(target);
      requireFreshStatus(input.side, target.liveStatus, input.market.state);
      assertWalletStillMatches(walletClient, address);
      dispatch({ type: 'SIMULATE' });
      let tradeHash: Hash;
      if (input.side === 'buy') {
        const simulation = await publicClient.simulateContract({
          account: address,
          address: input.market.curve,
          abi: artistBondingCurveAbi,
          functionName: 'buyExactIn',
          args: [input.amountIn, minimumOutput, address, deadline],
        });
        dispatch({ type: 'REQUEST_TRADE' });
        assertWalletStillMatches(walletClient, address);
        tradeHash = await walletClient.writeContract(simulation.request);
      } else {
        const simulation = await publicClient.simulateContract({
          account: address,
          address: input.market.curve,
          abi: artistBondingCurveAbi,
          functionName: 'sellExactIn',
          args: [input.amountIn, minimumOutput, address, deadline],
        });
        dispatch({ type: 'REQUEST_TRADE' });
        assertWalletStillMatches(walletClient, address);
        tradeHash = await walletClient.writeContract(simulation.request);
      }
      dispatch({ type: 'TRADE_SUBMITTED', hash: tradeHash });
      const receipt = await requireSuccessfulReceipt(publicClient, tradeHash);
      requireExpectedArtistTradeEvent(
        receipt,
        input.market.curve,
        address,
        input.side
      );

      dispatch({ type: 'RECONCILE' });
      await input.reconcile();
      dispatch({ type: 'CONFIRM' });
    } catch (error) {
      if (error instanceof WaitForTransactionReceiptTimeoutError) {
        dispatch({
          type: 'CONFIRMATION_UNKNOWN',
          error:
            'The transaction was submitted, but its confirmation timed out. Check the explorer before retrying.',
        });
      } else {
        dispatch({ type: 'FAIL', error: safeErrorMessage(error) });
      }
    }
  }, [
    address,
    input,
    permission.allowed,
    permission.reason,
    publicClient,
    walletChainId,
    walletClient,
  ]);

  return {
    permission,
    transaction,
    execute,
    reset: () => dispatch({ type: 'RESET' }),
  };
}

async function readFreshQuote(
  publicClient: ArtistPublicClient,
  curve: Address,
  side: TradeSide,
  amountIn: bigint
): Promise<ArtistQuote> {
  if (side === 'buy') {
    const [amountOut, fee, grossUsed, refund] = await publicClient.readContract(
      {
        address: curve,
        abi: artistBondingCurveAbi,
        functionName: 'quoteBuyExactIn',
        args: [amountIn],
      }
    );
    return { amountIn, amountOut, fee, grossUsed, refund };
  }

  const [amountOut, fee] = await publicClient.readContract({
    address: curve,
    abi: artistBondingCurveAbi,
    functionName: 'quoteSellExactIn',
    args: [amountIn],
  });
  return { amountIn, amountOut, fee, grossUsed: amountIn, refund: 0n };
}

async function requireSuccessfulReceipt(
  publicClient: ArtistPublicClient,
  hash: Hash
): Promise<TransactionReceipt> {
  const receipt = await publicClient.waitForTransactionReceipt({
    hash,
    confirmations: 1,
    timeout: 120_000,
  });
  if (receipt.status !== 'success') {
    throw new Error(`Transaction ${hash} reverted.`);
  }
  return receipt;
}

function assertWalletStillMatches(
  walletClientInput: unknown,
  expectedAddress: Address
): void {
  const walletClient = walletClientInput as {
    account?: { address: Address };
    chain?: { id: number };
  };
  if (
    !walletClient.account ||
    walletClient.account.address.toLowerCase() !== expectedAddress.toLowerCase()
  ) {
    throw new Error('The connected account changed before submission.');
  }
  if (walletClient.chain?.id !== baseSepoliaRehearsal.chainId) {
    throw new Error('The connected chain changed before submission.');
  }
}

function requireVerifiedTarget(
  target: Awaited<ReturnType<typeof verifyArtistMarketTarget>>
): void {
  if (!target.verified) {
    throw new Error(
      `Market target verification failed: ${target.failures.join(', ')}.`
    );
  }
}

function requireFreshStatus(
  side: TradeSide,
  liveStatus: number | null,
  staticState: string
): void {
  const permission = getTradePermission({
    side,
    liveStatus,
    staticState,
    writesEnabled: true,
    walletConnected: true,
  });
  if (!permission.allowed)
    throw new Error(permission.reason ?? 'Market is not tradeable.');
}

function requireExpectedArtistTradeEvent(
  receipt: TransactionReceipt,
  curve: Address,
  expectedTrader: Address,
  side: TradeSide
): void {
  const matchingEvent = receipt.logs
    .filter((log) => log.address.toLowerCase() === curve.toLowerCase())
    .map((log) => {
      try {
        return decodeEventLog({
          abi: artistBondingCurveAbi,
          data: log.data,
          topics: log.topics,
          eventName: 'ArtistTrade',
          strict: true,
        });
      } catch {
        return null;
      }
    })
    .find((event) => {
      if (!event || event.eventName !== 'ArtistTrade') return false;
      const args = event.args;
      return (
        args.trader.toLowerCase() === expectedTrader.toLowerCase() &&
        args.recipient.toLowerCase() === expectedTrader.toLowerCase() &&
        args.isBuy === (side === 'buy')
      );
    });

  if (!matchingEvent) {
    throw new Error(
      'The receipt did not contain the expected ArtistTrade reconciliation event.'
    );
  }
}
