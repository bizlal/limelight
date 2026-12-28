import { useEffect, useMemo, useState } from 'react';
import { FiSearch } from 'react-icons/fi';
import { ArtistCard } from '../artists/ArtistCard';
import { API_ENDPOINTS } from '../catalog/endpoints';
import { PREVIEW_ARTISTS, PREVIEW_TRACKS } from '../catalog/previewData';
import { TrackCard } from '../catalog/TrackCard';
import type { ArtistSummary, MusicTrack } from '../catalog/types';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';
import { EmptyState, SkeletonGrid } from '../../shared/ui/AsyncState';

interface SearchResult {
  tracks: MusicTrack[];
  artists: ArtistSummary[];
}

export function SearchPage({ query }: { query: string }) {
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(Boolean(query));
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    if (!query) {
      setLoading(false);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    Promise.all([
      fetch(
        `${API_ENDPOINTS.musicSearch}?q=${encodeURIComponent(
          query
        )}&type=songs`,
        { signal: controller.signal, credentials: 'include' }
      ),
      fetch(
        `${API_ENDPOINTS.musicSearch}?q=${encodeURIComponent(
          query
        )}&type=artists`,
        { signal: controller.signal, credentials: 'include' }
      ),
    ])
      .then(async ([songsResponse, artistsResponse]) => {
        if (!songsResponse.ok || !artistsResponse.ok)
          throw new Error('Search is unavailable.');
        const [songsPayload, artistsPayload] = await Promise.all([
          songsResponse.json(),
          artistsResponse.json(),
        ]);
        setResult({
          tracks: Array.isArray(songsPayload)
            ? songsPayload
            : songsPayload.tracks || songsPayload.results || [],
          artists: (Array.isArray(artistsPayload)
            ? artistsPayload
            : artistsPayload.artists || artistsPayload.results || []
          ).map((artist: ArtistSummary) => ({
            ...artist,
            source: 'apple_music' as const,
          })),
        });
        setUnavailable(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setResult(null);
          setUnavailable(true);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query]);

  const preview = useMemo(() => {
    const lowered = query.toLowerCase();
    return {
      tracks: PREVIEW_TRACKS.filter((track) =>
        `${track.title} ${track.artist.name}`.toLowerCase().includes(lowered)
      ),
      artists: PREVIEW_ARTISTS.filter((artist) =>
        `${artist.name} ${artist.handle}`.toLowerCase().includes(lowered)
      ),
    };
  }, [query]);
  const shown = result || (unavailable ? preview : { tracks: [], artists: [] });

  return (
    <div className="lmlt-page">
      <header className="lmlt-page-header">
        <span className="lmlt-eyebrow">
          <FiSearch /> Search Limelight
        </span>
        <h1>
          {query ? (
            <>
              Results for <q>{query}</q>
            </>
          ) : (
            'Find your next sound'
          )}
        </h1>
        {unavailable && (
          <div className="lmlt-preview-notice">
            <PreviewBadge />
            <span>
              Live search is unavailable. Any matching items below are labeled
              previews.
            </span>
          </div>
        )}
      </header>
      {loading ? (
        <SkeletonGrid />
      ) : !query ? (
        <EmptyState
          title="Start with an artist or track"
          message="Use the search field in the navigation bar."
        />
      ) : shown.tracks.length === 0 && shown.artists.length === 0 ? (
        <EmptyState
          title="No results found"
          message={`Nothing matched “${query}”.`}
        />
      ) : (
        <>
          {shown.artists.length > 0 && (
            <section className="lmlt-section">
              <h2>Artists</h2>
              <div className="lmlt-artist-strip">
                {shown.artists.map((artist) => (
                  <ArtistCard
                    artist={artist}
                    key={artist.id}
                    preview={!result}
                  />
                ))}
              </div>
            </section>
          )}
          {shown.tracks.length > 0 && (
            <section className="lmlt-section">
              <h2>Tracks</h2>
              <div className="lmlt-card-grid">
                {shown.tracks.map((track) => (
                  <TrackCard
                    track={track}
                    queue={shown.tracks}
                    key={track.id}
                  />
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
