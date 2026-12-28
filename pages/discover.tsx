import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { DiscoveryPage } from '@/src/features/discovery/DiscoveryPage';

function DiscoverRoute() {
  return (
    <LimelightApp title="Discover">
      <DiscoveryPage />
    </LimelightApp>
  );
}

DiscoverRoute.getLayout = limelightRouteLayout;
export default DiscoverRoute;
