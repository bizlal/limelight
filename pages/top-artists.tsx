import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { ArtistsPage } from '@/src/features/artists/ArtistsPage';

function TopArtistsRoute() {
  return (
    <LimelightApp title="Top Artists">
      <ArtistsPage />
    </LimelightApp>
  );
}

TopArtistsRoute.getLayout = limelightRouteLayout;
export default TopArtistsRoute;
