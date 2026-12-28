import type { ReactElement } from 'react';

import { LimelightApp } from '@/src/core/shell/LimelightApp';
import { ProtocolOverview } from '@/src/features/protocol/components/ProtocolOverview';

function ProtocolIndexPage() {
  return (
    <LimelightApp title="Protocol">
      <ProtocolOverview />
    </LimelightApp>
  );
}

ProtocolIndexPage.getLayout = (page: ReactElement) => page;

export default ProtocolIndexPage;
