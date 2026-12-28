import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { UploadTrackPage } from '@/src/features/social/UploadTrackPage';

function UploadTrackRoute() {
  return (
    <LimelightApp title="Share Music">
      <UploadTrackPage />
    </LimelightApp>
  );
}

UploadTrackRoute.getLayout = limelightRouteLayout;
export default UploadTrackRoute;
