import { useState } from 'react';
import {
  FiCheckCircle,
  FiMoreHorizontal,
  FiPlay,
  FiUserPlus,
} from 'react-icons/fi';
import { catalogApi } from '../catalog/api';
import { PREVIEW_ARTISTS, PREVIEW_TRACKS } from '../catalog/previewData';
import { TrackCard } from '../catalog/TrackCard';
import { useRemoteData } from '../catalog/useRemoteData';
import { usePlayback } from '../playback/PlaybackProvider';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';
import { EmptyState } from '../../shared/ui/AsyncState';

const tabs = ['Releases', 'Collectibles', 'Repost', 'Likes'] as const;

export function ArtistDetailPage({ artistId }: { artistId: string }) {
  const remote = useRemoteData(
    (signal) => catalogApi.artist(artistId, signal),
    `artist:${artistId}`
  );
  const fallback =
    PREVIEW_ARTISTS.find(
      (artist) => artist.id === artistId || artist.handle === artistId
    ) || PREVIEW_ARTISTS[0];
  const artist = remote.data || fallback;
  const tracks =
    remote.data?.tracks ||
    PREVIEW_TRACKS.filter((track) => track.artist.id === fallback.id);
  const preview = !remote.data;
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>('Releases');
  const player = usePlayback();
  if (/^\d{1,20}$/.test(artistId)) {
    return (
      <EmptyState
        title="Apple Music artists are share-only"
        message="Limelight does not create an internal artist profile from an Apple Music result. Linked Discognizer artists use a verified /r/ identity."
      />
    );
  }
  return (
    <div className="lmlt-page lmlt-artist-detail">
      <section className="lmlt-artist-hero">
        <img src={artist.imageUrl || '/limelight/lmlt.jpg'} alt="" />
        <div className="lmlt-artist-hero-overlay" />
        <div className="lmlt-artist-hero-copy">
          {preview && <PreviewBadge />}
          <span className="lmlt-eyebrow">Artist</span>
          <h1>
            {artist.name}{' '}
            {artist.verified && <FiCheckCircle aria-label="Verified" />}
          </h1>
          <p>{artist.bio || 'Independent artist on Limelight.'}</p>
          <div className="lmlt-hero-actions">
            <button
              className="lmlt-gradient-button"
              disabled={!tracks.length}
              onClick={() =>
                tracks[0] && void player.playTrack(tracks[0], tracks)
              }
            >
              <FiPlay /> Play
            </button>
            <button className="lmlt-secondary-button" disabled={preview}>
              <FiUserPlus /> Follow
            </button>
            <button
              className="lmlt-icon-button"
              aria-label="More artist options"
            >
              <FiMoreHorizontal />
            </button>
          </div>
        </div>
      </section>
      <nav className="lmlt-tabs" aria-label="Artist profile sections">
        {tabs.map((tab) => (
          <button
            className={activeTab === tab ? 'is-active' : ''}
            onClick={() => setActiveTab(tab)}
            key={tab}
          >
            {tab}
          </button>
        ))}
      </nav>
      <section className="lmlt-tab-panel" aria-live="polite">
        {activeTab === 'Releases' &&
          (tracks.length ? (
            <>
              <div className="lmlt-section-heading">
                <div>
                  <span className="lmlt-eyebrow">Discography</span>
                  <h2>Popular songs</h2>
                </div>
              </div>
              <div className="lmlt-card-grid">
                {tracks.map((track) => (
                  <TrackCard key={track.id} track={track} queue={tracks} />
                ))}
              </div>
            </>
          ) : (
            <EmptyState
              title="No releases yet"
              message="Published tracks will appear here."
            />
          ))}
        {activeTab === 'Collectibles' && (
          <EmptyState
            title="No public collectibles"
            message="Only publicly indexed artist collectibles appear here."
          />
        )}
        {activeTab === 'Repost' && (
          <EmptyState
            title="No reposts yet"
            message="Public reposts will appear here."
          />
        )}
        {activeTab === 'Likes' && (
          <EmptyState
            title="Likes are private"
            message="This artist has not chosen to make likes public."
          />
        )}
      </section>
    </div>
  );
}
