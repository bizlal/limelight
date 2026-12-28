import { formatUnits, type Address } from 'viem';

import { MARKET_STATUS } from './core/protocol-core.cjs';

const Q96 = 2n ** 96n;
const DISPLAY_SCALE = 10n ** 18n;

const statusLabels = new Map<number, string>([
  [MARKET_STATUS.UNINITIALIZED, 'Uninitialized'],
  [MARKET_STATUS.BATCH_OPEN, 'Opening batch'],
  [MARKET_STATUS.CURVE_ACTIVE, 'Curve active'],
  [MARKET_STATUS.BUYS_PAUSED, 'Buys paused'],
  [MARKET_STATUS.ALL_PAUSED, 'All trades paused'],
  [MARKET_STATUS.GRADUATING, 'Graduating'],
  [MARKET_STATUS.GRADUATED, 'Graduated'],
  [MARKET_STATUS.CANCELLED, 'Cancelled'],
]);

export function marketStatusLabel(status: number | null | undefined): string {
  if (status == null) return 'Live status unavailable';
  return statusLabels.get(status) ?? `Unknown state (${status})`;
}

export function formatAddress(address: Address | string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function formatTokenAmount(
  value: bigint | null | undefined,
  decimals = 18,
  maximumFractionDigits = 4
): string {
  if (value == null) return '—';
  const raw = formatUnits(value, decimals);
  const numeric = Number(raw);
  if (!Number.isFinite(numeric)) return raw;
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits,
    notation: Math.abs(numeric) >= 1_000_000 ? 'compact' : 'standard',
  }).format(numeric);
}

export function formatBasisPoints(
  value: number | bigint | null | undefined
): string {
  if (value == null) return '—';
  return `${(Number(value) / 100).toFixed(2)}%`;
}

export function formatSpotPriceX96(value: bigint | null | undefined): string {
  if (value == null) return '—';
  const scaled = (value * DISPLAY_SCALE) / Q96;
  return `${formatTokenAmount(scaled, 18, 8)} LMLT`;
}

export function formatTimestamp(
  value: bigint | number | null | undefined
): string {
  if (value == null || Number(value) === 0) return '—';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(Number(value) * 1_000));
}

export function safeErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    const firstLine = error.message.split('\n')[0]?.trim();
    return firstLine || 'Transaction failed';
  }
  return 'Transaction failed';
}
