import type { GetServerSideProps } from 'next';
import {
  LimelightApp,
  limelightRouteLayout,
} from '@/src/core/shell/LimelightApp';
import { SearchPage } from '@/src/features/search/SearchPage';

function SearchRoute({ searchTerm }: { searchTerm: string }) {
  return (
    <LimelightApp title="Search">
      <SearchPage query={searchTerm} />
    </LimelightApp>
  );
}

SearchRoute.getLayout = limelightRouteLayout;
export default SearchRoute;

export const getServerSideProps: GetServerSideProps = async ({ params }) => ({
  props: {
    searchTerm: typeof params?.searchTerm === 'string' ? params.searchTerm : '',
  },
});
