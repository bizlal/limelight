import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { TopChartsPage } from '@/src/features/catalog/TopChartsPage';

function TopChartsRoute() {
  return (
    <LimelightApp title="Top Charts">
      <TopChartsPage />
    </LimelightApp>
  );
}

TopChartsRoute.getLayout = limelightRouteLayout;
export default TopChartsRoute;
