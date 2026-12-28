import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { CreateProfilePage } from '@/src/features/profile/CreateProfilePage';

function CreateProfileRoute() {
  return (
    <LimelightApp title="Create Profile">
      <CreateProfilePage />
    </LimelightApp>
  );
}

CreateProfileRoute.getLayout = limelightRouteLayout;
export default CreateProfileRoute;
