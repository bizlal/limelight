import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { ArtistOnboardingPage } from '@/src/features/artists/ArtistOnboardingPage';

function ArtistCreateRoute() {
  return (
    <LimelightApp title="Create Artist Profile">
      <ArtistOnboardingPage />
    </LimelightApp>
  );
}

ArtistCreateRoute.getLayout = limelightRouteLayout;
export default ArtistCreateRoute;
