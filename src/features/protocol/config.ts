import { getAddress, isAddress, type Address } from 'viem';

import { validateRuntimeCoordinates } from './core/protocol-core.cjs';
import { baseSepoliaRehearsal, genesisDeployment } from './manifest';

const publicProtocolEnvironment = {
  NEXT_PUBLIC_PROTOCOL_CHAIN_ID: process.env.NEXT_PUBLIC_PROTOCOL_CHAIN_ID,
  NEXT_PUBLIC_PROTOCOL_ENVIRONMENT:
    process.env.NEXT_PUBLIC_PROTOCOL_ENVIRONMENT,
  NEXT_PUBLIC_PROTOCOL_CANONICAL: process.env.NEXT_PUBLIC_PROTOCOL_CANONICAL,
  NEXT_PUBLIC_PROTOCOL_ABI_VERSION:
    process.env.NEXT_PUBLIC_PROTOCOL_ABI_VERSION,
  NEXT_PUBLIC_PROTOCOL_SOURCE_SLUG:
    process.env.NEXT_PUBLIC_PROTOCOL_SOURCE_SLUG,
  NEXT_PUBLIC_PROTOCOL_DEPLOYMENT_BLOCK:
    process.env.NEXT_PUBLIC_PROTOCOL_DEPLOYMENT_BLOCK,
  NEXT_PUBLIC_PROTOCOL_LMLT_ADDRESS:
    process.env.NEXT_PUBLIC_PROTOCOL_LMLT_ADDRESS,
  NEXT_PUBLIC_PROTOCOL_FACTORY_ADDRESS:
    process.env.NEXT_PUBLIC_PROTOCOL_FACTORY_ADDRESS,
  NEXT_PUBLIC_PROTOCOL_REGISTRY_ADDRESS:
    process.env.NEXT_PUBLIC_PROTOCOL_REGISTRY_ADDRESS,
  NEXT_PUBLIC_ARTIST_TRADING_ENABLED:
    process.env.NEXT_PUBLIC_ARTIST_TRADING_ENABLED,
  NEXT_PUBLIC_LMLT_GENESIS_TRADING_ENABLED:
    process.env.NEXT_PUBLIC_LMLT_GENESIS_TRADING_ENABLED,
  NEXT_PUBLIC_MARKET_LAUNCH_ENABLED:
    process.env.NEXT_PUBLIC_MARKET_LAUNCH_ENABLED,
  NEXT_PUBLIC_GRADUATION_ENABLED: process.env.NEXT_PUBLIC_GRADUATION_ENABLED,
};

const validated = validateRuntimeCoordinates(publicProtocolEnvironment, {
  chainId: baseSepoliaRehearsal.chainId,
  environment: baseSepoliaRehearsal.environment,
  abiVersion: baseSepoliaRehearsal.abiVersion,
  sourceSlug: baseSepoliaRehearsal.sourceSlug,
  deploymentBlock: baseSepoliaRehearsal.factoryDeploymentBlock,
  lmltAddress: baseSepoliaRehearsal.lmltAddress,
  factoryAddress: baseSepoliaRehearsal.factoryAddress,
  registryAddress: baseSepoliaRehearsal.artistRegistryAddress,
  canonical: baseSepoliaRehearsal.canonical,
  transactionsEnabled: baseSepoliaRehearsal.transactionsEnabled,
  runtimeHashesAvailable: baseSepoliaRehearsal.runtimeCodeHashes !== null,
});

function validatedAddress(value: string, fallback: Address): Address {
  if (!isAddress(value, { strict: true })) return fallback;
  return getAddress(value);
}

export const protocolRuntime = Object.freeze({
  ...validated,
  chainId: baseSepoliaRehearsal.chainId,
  deploymentBlock: baseSepoliaRehearsal.factoryDeploymentBlock,
  lmltAddress: validatedAddress(
    validated.lmltAddress,
    baseSepoliaRehearsal.lmltAddress
  ),
  factoryAddress: validatedAddress(
    validated.factoryAddress,
    baseSepoliaRehearsal.factoryAddress
  ),
  mode: 'rehearsal-read-only' as const,
  artistTradingEnabled: false as const,
  genesisTradingEnabled: false as const,
  marketLaunchEnabled: false as const,
  graduationEnabled: false as const,
});

export const genesisRuntime = Object.freeze({
  ...genesisDeployment,
  writesEnabled: false as const,
  approvalsEnabled: false as const,
  quotesEnabled: false as const,
});
