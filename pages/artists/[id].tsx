import type { GetServerSideProps } from 'next';
import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { ArtistDetailPage } from '@/src/features/artists/ArtistDetailPage';

function ArtistRoute({ artistId }: { artistId: string }) {
  return (
    <LimelightApp title="Artist">
      {artistId && <ArtistDetailPage artistId={artistId} />}
    </LimelightApp>
  );
}

ArtistRoute.getLayout = limelightRouteLayout;
export default ArtistRoute;

export const getServerSideProps: GetServerSideProps = async ({ params }) => ({
  props: { artistId: typeof params?.id === 'string' ? params.id : '' },
});
