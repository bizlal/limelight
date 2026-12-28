import { createConfig, http } from 'wagmi';
import { baseSepolia } from 'wagmi/chains';
import { injected } from 'wagmi/connectors';

const configuredRpcUrl = process.env.NEXT_PUBLIC_BASE_RPC_URL?.trim();

export const protocolChain = {
  ...baseSepolia,
  name: 'Base Sepolia',
};

export const wagmiConfig = createConfig({
  chains: [protocolChain],
  connectors: [
    injected({
      shimDisconnect: true,
    }),
  ],
  ssr: true,
  transports: {
    [protocolChain.id]: http(configuredRpcUrl || 'https://sepolia.base.org'),
  },
});
