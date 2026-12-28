import type { ReactElement } from 'react';

import { LimelightApp } from '@/src/core/shell/LimelightApp';
import { VestingPage } from '@/src/features/protocol/components/VestingPage';

function VestingRoute() {
  return (
    <LimelightApp title="Vesting & claims">
      <VestingPage />
    </LimelightApp>
  );
}

VestingRoute.getLayout = (page: ReactElement) => page;

export default VestingRoute;
