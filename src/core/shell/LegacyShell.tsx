import dynamic from 'next/dynamic';
import type { PropsWithChildren } from 'react';

const ExistingLayout = dynamic(
  () => import('@/components/Layout/Layout').then((module) => module.default),
  { ssr: false }
);

export function LegacyShell({ children }: PropsWithChildren) {
  const hasPrivy = Boolean(process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim());

  if (!hasPrivy) {
    return <main>{children}</main>;
  }

  return <ExistingLayout>{children}</ExistingLayout>;
}
