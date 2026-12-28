import { useAccount, useConnect, useDisconnect, useSwitchChain } from 'wagmi';

import { protocolChain } from './wagmi';

function shortenAddress(address: string) {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

interface WalletControlProps {
  className?: string;
  connectedLabel?: 'address' | 'connected';
}

export function WalletControl({
  className,
  connectedLabel = 'address',
}: WalletControlProps) {
  const { address, chainId, isConnected } = useAccount();
  const {
    connect,
    connectors,
    error: connectError,
    isPending: isConnecting,
  } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const connector =
    connectors.find((item) => item.type === 'injected') ?? connectors[0];
  const wrongChain = isConnected && chainId !== protocolChain.id;

  const handleClick = () => {
    if (!isConnected) {
      if (connector) connect({ connector });
      return;
    }

    if (wrongChain) {
      switchChain({ chainId: protocolChain.id });
      return;
    }

    disconnect();
  };

  let label = 'Connect';
  if (!connector && !isConnected) label = 'Wallet unavailable';
  if (isConnecting) label = 'Connecting…';
  if (wrongChain) label = isSwitching ? 'Switching…' : 'Switch to Base Sepolia';
  if (isConnected && address && !wrongChain) {
    label =
      connectedLabel === 'connected' ? 'Connected' : shortenAddress(address);
  }

  return (
    <button
      aria-describedby={connectError ? 'wallet-connect-error' : undefined}
      className={className}
      disabled={(!connector && !isConnected) || isConnecting || isSwitching}
      onClick={handleClick}
      title={isConnected && !wrongChain ? 'Disconnect wallet' : undefined}
      type="button"
    >
      {label}
      {connectError ? (
        <span className="lmlt-sr-only" id="wallet-connect-error">
          Wallet connection was not completed.
        </span>
      ) : null}
    </button>
  );
}
