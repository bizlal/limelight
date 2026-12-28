import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { AroundYouPage } from '@/src/features/discovery/AroundYouPage';

function AroundYouRoute() {
  return (
    <LimelightApp title="Around You">
      <AroundYouPage />
    </LimelightApp>
  );
}

AroundYouRoute.getLayout = limelightRouteLayout;
export default AroundYouRoute;
