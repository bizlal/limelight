import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { LikedSongsPage } from '@/src/features/library/LikedSongsPage';

function LikedSongsRoute() {
  return (
    <LimelightApp title="Liked Songs">
      <LikedSongsPage />
    </LimelightApp>
  );
}

LikedSongsRoute.getLayout = limelightRouteLayout;
export default LikedSongsRoute;
