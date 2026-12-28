import type { GetServerSideProps } from 'next';
import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { DiscognizerProfilePage } from '@/src/features/profile/ProfilePage';

function DiscognizerProfileRoute({ discognizerId }: { discognizerId: string }) {
  return (
    <LimelightApp title="Discognizer Artist">
      {discognizerId && (
        <DiscognizerProfilePage discognizerId={discognizerId} />
      )}
    </LimelightApp>
  );
}

DiscognizerProfileRoute.getLayout = limelightRouteLayout;
export default DiscognizerProfileRoute;

export const getServerSideProps: GetServerSideProps = async ({ params }) => ({
  props: {
    discognizerId:
      typeof params?.discognizerId === 'string' ? params.discognizerId : '',
  },
});
