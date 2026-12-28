import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { DiscoveryPage } from '@/src/features/discovery/DiscoveryPage';

function HomeRoute() {
  return (
    <LimelightApp description="Discover, play, and share independent music on Limelight.">
      <DiscoveryPage />
    </LimelightApp>
  );
}

HomeRoute.getLayout = limelightRouteLayout;
export default HomeRoute;
