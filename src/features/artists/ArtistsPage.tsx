import { ArtistCard } from './ArtistCard';
import { catalogApi } from '../catalog/api';
import { PREVIEW_DISCOVERY } from '../catalog/previewData';
import { useRemoteData } from '../catalog/useRemoteData';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';
import { SkeletonGrid } from '../../shared/ui/AsyncState';

export function ArtistsPage() {
  const remote = useRemoteData(
    (signal) => catalogApi.discovery(signal),
    'artists'
  );
  const artists = remote.data?.artists || PREVIEW_DISCOVERY.artists;
  const preview = !remote.data || remote.data.source === 'preview';
  return (
    <div className="lmlt-page">
      <header className="lmlt-page-header">
        <span className="lmlt-eyebrow">People shaping the sound</span>
        <h1>Discover top artists</h1>
        <p>Follow independent artists and find every release in one place.</p>
        {preview && <PreviewBadge label="Layout preview" />}
      </header>
      {remote.loading ? (
        <SkeletonGrid />
      ) : (
        <div className="lmlt-artist-directory">
          {artists.map((artist) => (
            <ArtistCard artist={artist} key={artist.id} preview={preview} />
          ))}
        </div>
      )}
    </div>
  );
}
