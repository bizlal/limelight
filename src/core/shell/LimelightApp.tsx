import type { ReactNode } from 'react';
import { PlaybackProvider } from '../../features/playback/PlaybackProvider';
import { AppShell } from './AppShell';

interface LimelightAppProps {
  children: ReactNode;
  title?: string;
  description?: string;
}

export function LimelightApp(props: LimelightAppProps) {
  return (
    <PlaybackProvider>
      <AppShell {...props} />
    </PlaybackProvider>
  );
}

export function limelightRouteLayout(page: ReactNode) {
  return page;
}
