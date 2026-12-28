import { useRouter } from 'next/router';
import type { ReactElement } from 'react';

import { LimelightApp } from '@/src/core/shell/LimelightApp';
import { ArtistMarketRoute } from '@/src/features/protocol/components/ArtistMarketPage';

function ArtistTokenMarketPage() {
  const router = useRouter();
  return (
    <LimelightApp title="Artist market">
      <ArtistMarketRoute address={router.query.address} />
    </LimelightApp>
  );
}

ArtistTokenMarketPage.getLayout = (page: ReactElement) => page;

export default ArtistTokenMarketPage;
