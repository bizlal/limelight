import type { ReactElement } from 'react';

import { LimelightApp } from '@/src/core/shell/LimelightApp';
import { GovernancePage } from '@/src/features/protocol/components/GovernancePage';

function ProtocolGovernancePage() {
  return (
    <LimelightApp title="Governance">
      <GovernancePage />
    </LimelightApp>
  );
}

ProtocolGovernancePage.getLayout = (page: ReactElement) => page;

export default ProtocolGovernancePage;
