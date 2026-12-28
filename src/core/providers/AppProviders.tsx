import { PrivyProvider } from '@privy-io/react-auth';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import type { PropsWithChildren, ReactNode } from 'react';
import { useState } from 'react';
import { WagmiProvider } from 'wagmi';

import { protocolChain, wagmiConfig } from './wagmi';

function OptionalPrivyProvider({ children }: PropsWithChildren): ReactNode {
  const appId = process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim();

  if (!appId) {
    return children;
  }

  return (
    <PrivyProvider
      appId={appId}
      config={{
        defaultChain: protocolChain,
        supportedChains: [protocolChain],
        appearance: {
          accentColor: '#db4b7b',
          theme: '#121212',
          showWalletLoginFirst: false,
          logo: '/images/limelight.png',
          walletChainType: 'ethereum-only',
        },
        loginMethods: ['email', 'wallet'],
        embeddedWallets: {
          ethereum: {
            createOnLogin: 'users-without-wallets',
          },
        },
      }}
    >
      {children}
    </PrivyProvider>
  );
}

export function AppProviders({ children }: PropsWithChildren) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            staleTime: 30_000,
            refetchOnWindowFocus: false,
          },
          mutations: {
            retry: false,
          },
        },
      })
  );

  return (
    <OptionalPrivyProvider>
      <QueryClientProvider client={queryClient}>
        <WagmiProvider config={wagmiConfig}>
          <ThemeProvider attribute="data-theme" defaultTheme="dark">
            {children}
          </ThemeProvider>
        </WagmiProvider>
      </QueryClientProvider>
    </OptionalPrivyProvider>
  );
}
