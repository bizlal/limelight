import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { LibraryPage } from '@/src/features/library/LibraryPage';

function LibraryRoute() {
  return (
    <LimelightApp title="Your Library">
      <LibraryPage />
    </LimelightApp>
  );
}

LibraryRoute.getLayout = limelightRouteLayout;
export default LibraryRoute;
