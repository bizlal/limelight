import type { GetServerSideProps } from 'next';
import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { ProfilePage } from '@/src/features/profile/ProfilePage';

function ProfileRoute({ handle }: { handle: string }) {
  return (
    <LimelightApp title="Profile">
      {handle && <ProfilePage handle={handle} />}
    </LimelightApp>
  );
}

ProfileRoute.getLayout = limelightRouteLayout;
export default ProfileRoute;

export const getServerSideProps: GetServerSideProps = async ({ params }) => ({
  props: { handle: typeof params?.handle === 'string' ? params.handle : '' },
});
