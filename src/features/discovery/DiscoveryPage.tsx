import Link from 'next/link';
import { useMemo, useState } from 'react';
import { FiChevronDown, FiTrendingUp } from 'react-icons/fi';
import { ArtistCard } from '../artists/ArtistCard';
import { catalogApi } from '../catalog/api';
import { PREVIEW_DISCOVERY } from '../catalog/previewData';
import { TrackCard } from '../catalog/TrackCard';
import { useRemoteData } from '../catalog/useRemoteData';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';
import { SkeletonGrid } from '../../shared/ui/AsyncState';

const GENRES = [
  'All',
  'Afrobeat',
  'Alternative',
  'Electronic',
  'Hip-Hop',
  'Indie',
  'Jazz',
  'Pop',
  'R&B',
  'Rock',
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 18) return 'Good Afternoon';
  return 'Good Evening';
}

export function DiscoveryPage() {
  const remote = useRemoteData(
    (signal) => catalogApi.discovery(signal),
    'discovery'
  );
  const [genre, setGenre] = useState('All');
  const discovery = remote.data || PREVIEW_DISCOVERY;
  const isPreview = !remote.data || discovery.source === 'preview';
  const tracks = useMemo(
    () =>
      genre === 'All'
        ? discovery.tracks
        : discovery.tracks.filter(
            (track) => track.genre?.toLowerCase() === genre.toLowerCase()
          ),
    [discovery.tracks, genre]
  );

  return (
    <div className="lmlt-page lmlt-discovery">
      <section className="lmlt-greeting-card">
        <div>
          <span className="lmlt-eyebrow">
            <FiTrendingUp /> Limelight music network
          </span>
          <h1>{greeting()}</h1>
          <p>
            Discover music, follow the artists behind it, and take their sound
            with you.
          </p>
          <div className="lmlt-hero-actions">
            <Link className="lmlt-gradient-button" href="#top-charts">
              Start listening
            </Link>
            <Link className="lmlt-secondary-button" href="/upload-track">
              Share music
            </Link>
          </div>
        </div>
        <img src="/limelight/double-lmlt.svg" alt="" aria-hidden="true" />
        <dl className="lmlt-network-stats">
          <div>
            <dt>Artists</dt>
            <dd>{isPreview ? '—' : discovery.artists.length}</dd>
          </div>
          <div>
            <dt>Tracks</dt>
            <dd>{isPreview ? '—' : discovery.tracks.length}</dd>
          </div>
          <div>
            <dt>Market volume</dt>
            <dd>—</dd>
          </div>
        </dl>
      </section>

      {isPreview && !remote.loading && (
        <div className="lmlt-preview-notice" role="status">
          <PreviewBadge />
          <span>
            Live discovery is not configured here yet. The cards below are
            labeled layout previews.
          </span>
        </div>
      )}

      <section className="lmlt-section">
        <div className="lmlt-section-heading">
          <div>
            <span className="lmlt-eyebrow">New to the community</span>
            <h2>Latest users</h2>
          </div>
          <Link href="/top-artists">View all</Link>
        </div>
        <div className="lmlt-artist-strip">
          {discovery.artists.map((artist) => (
            <ArtistCard artist={artist} key={artist.id} preview={isPreview} />
          ))}
        </div>
      </section>

      <section className="lmlt-section">
        <div className="lmlt-section-heading">
          <div>
            <span className="lmlt-eyebrow">Built around artists</span>
            <h2>Featured artists</h2>
          </div>
        </div>
        <div className="lmlt-featured-artists">
          {discovery.artists.slice(0, 3).map((artist, index) => (
            <Link
              href={`/artists/${artist.id}`}
              className="lmlt-featured-artist"
              key={artist.id}
            >
              <img src={artist.imageUrl || '/limelight/lmlt.jpg'} alt="" />
              <div>
                <span>0{index + 1}</span>
                <h3>{artist.name}</h3>
                <p>{artist.genres?.join(' / ') || 'Independent artist'}</p>
                {isPreview && <PreviewBadge />}
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="lmlt-section">
        <div className="lmlt-section-heading">
          <div>
            <span className="lmlt-eyebrow">Pick up where you left off</span>
            <h2>Recently played</h2>
          </div>
        </div>
        {remote.loading ? (
          <SkeletonGrid count={3} />
        ) : (
          <div className="lmlt-card-grid">
            {discovery.recentlyPlayed.map((track) => (
              <TrackCard
                key={track.id}
                track={track}
                queue={discovery.recentlyPlayed}
              />
            ))}
          </div>
        )}
      </section>

      <section className="lmlt-section" id="top-charts">
        <div className="lmlt-section-heading">
          <div>
            <span className="lmlt-eyebrow">What Limelight is playing</span>
            <h2>Top charts</h2>
          </div>
          <label className="lmlt-filter">
            <span className="lmlt-sr-only">Filter by genre</span>
            <select
              value={genre}
              onChange={(event) => setGenre(event.target.value)}
            >
              {GENRES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <FiChevronDown aria-hidden="true" />
          </label>
        </div>
        {remote.loading ? (
          <SkeletonGrid />
        ) : tracks.length ? (
          <div className="lmlt-card-grid">
            {tracks.map((track) => (
              <TrackCard key={track.id} track={track} queue={tracks} />
            ))}
          </div>
        ) : (
          <p className="lmlt-inline-empty">
            No tracks are available for {genre} yet.
          </p>
        )}
      </section>
    </div>
  );
}
