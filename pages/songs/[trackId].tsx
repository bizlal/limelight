import type { GetServerSideProps } from 'next';
import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { SongDetailPage } from '@/src/features/catalog/SongDetailPage';

function SongRoute({ trackId }: { trackId: string }) {
  return (
    <LimelightApp title="Track">
      {trackId && <SongDetailPage trackId={trackId} />}
    </LimelightApp>
  );
}

SongRoute.getLayout = limelightRouteLayout;
export default SongRoute;

export const getServerSideProps: GetServerSideProps = async ({ params }) => ({
  props: { trackId: typeof params?.trackId === 'string' ? params.trackId : '' },
});
