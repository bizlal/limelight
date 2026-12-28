import type { ReactElement } from 'react';

import { LimelightApp } from '@/src/core/shell/LimelightApp';
import { GenesisMarketPage } from '@/src/features/protocol/components/GenesisMarketPage';

function GenesisPage() {
  return (
    <LimelightApp title="LMLT Genesis">
      <GenesisMarketPage />
    </LimelightApp>
  );
}

GenesisPage.getLayout = (page: ReactElement) => page;

export default GenesisPage;
