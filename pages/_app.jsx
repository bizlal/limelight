import '@/assets/base.css';
import '@/src/styles/limelight.css';
import Head from 'next/head';
import { useEffect } from 'react';
import { Toaster } from 'react-hot-toast';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { AppProviders } from '@/src/core/providers/AppProviders';
import { LegacyShell } from '@/src/core/shell/LegacyShell';

export default function MyApp({ Component, pageProps }) {
  const projectId = process.env.NEXT_PUBLIC_CLARITY_PROJECT_ID?.trim();

  useEffect(() => {
    if (!projectId) return undefined;

    let cancelled = false;

    async function loadClarity() {
      try {
        const clarityModule = await import('@microsoft/clarity');
        if (!cancelled) clarityModule.default.init(projectId);
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('Clarity could not be initialized.', error);
        }
      }
    }

    loadClarity();

    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const needsPrivy = Boolean(Component.requiresPrivy);
  const hasPrivy = Boolean(process.env.NEXT_PUBLIC_PRIVY_APP_ID?.trim());
  const page =
    needsPrivy && !hasPrivy ? (
      <main className="legacy-config-notice">
        <h1>Sign-in is not configured</h1>
        <p>
          This route becomes available when the Limelight identity provider is
          configured.
        </p>
      </main>
    ) : (
      <Component {...pageProps} />
    );
  const getLayout =
    Component.getLayout || ((content) => <LegacyShell>{content}</LegacyShell>);

  return (
    <AppProviders>
      <Head>
        <title>Limelight</title>
        <meta
          name="description"
          content="Discover, share, and support independent music on Limelight."
        />
        <meta name="theme-color" content="#121212" />
      </Head>
      {getLayout(page)}
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />
      <SpeedInsights />
      <Analytics />
    </AppProviders>
  );
}
