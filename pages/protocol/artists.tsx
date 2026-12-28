import type { ReactElement } from 'react';

import { LimelightApp } from '@/src/core/shell/LimelightApp';
import { ArtistAuthorizationPage } from '@/src/features/protocol/components/ArtistAuthorizationPage';

function ProtocolArtistsPage() {
  return (
    <LimelightApp title="Artist authorization">
      <ArtistAuthorizationPage />
    </LimelightApp>
  );
}

ProtocolArtistsPage.getLayout = (page: ReactElement) => page;

export default ProtocolArtistsPage;
