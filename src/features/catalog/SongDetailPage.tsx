import Link from 'next/link';
import { FiPause, FiPlay } from 'react-icons/fi';
import { catalogApi } from './api';
import { PREVIEW_TRACKS } from './previewData';
import { useRemoteData } from './useRemoteData';
import { usePlayback } from '../playback/PlaybackProvider';
import { MusicShareMenu } from '../social/MusicShareMenu';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';
import { EmptyState } from '../../shared/ui/AsyncState';

export function SongDetailPage({ trackId }: { trackId: string }) {
  const remote = useRemoteData(
    (signal) => catalogApi.track(trackId, signal),
    `track:${trackId}`
  );
  const track =
    remote.data ||
    PREVIEW_TRACKS.find((item) => item.id === trackId) ||
    PREVIEW_TRACKS[0];
  const preview = !remote.data;
  const player = usePlayback();
  const isPlaying = player.activeTrack?.id === track.id && player.isPlaying;
  const artistTarget = track.artist.discognizerId
    ? `/r/${encodeURIComponent(track.artist.discognizerId)}`
    : track.source !== 'apple_music'
    ? `/artists/${encodeURIComponent(track.artist.id)}`
    : null;
  if (/^\d{1,32}$/.test(trackId)) {
    return (
      <div className="lmlt-page">
        <EmptyState
          title="Apple Music tracks are share-only"
          message="Search Apple Music on Limelight to preview a track and share its trusted catalog link. Internal artist and track pages are available only for linked Limelight or Discognizer identities."
          action={
            <Link
              className="lmlt-gradient-button"
              href={`/search/${encodeURIComponent(trackId)}`}
            >
              Return to search
            </Link>
          }
        />
      </div>
    );
  }
  return (
    <div className="lmlt-page lmlt-song-detail">
      <article className="lmlt-song-hero">
        <div className="lmlt-song-art">
          <img
            src={track.artworkUrl || '/limelight/lmlt.jpg'}
            alt={`${track.title} artwork`}
          />
          {preview && <PreviewBadge />}
        </div>
        <div>
          <span className="lmlt-eyebrow">
            {track.source === 'apple_music'
              ? 'Apple Music share'
              : 'Limelight track'}
          </span>
          <h1>{track.title}</h1>
          {artistTarget ? (
            <Link href={artistTarget}>{track.artist.name}</Link>
          ) : (
            <span className="lmlt-artist-share-only">
              {track.artist.name} · Apple Music share-only
            </span>
          )}
          <p>
            {[track.genre, track.locationLabel].filter(Boolean).join(' · ')}
          </p>
          <div className="lmlt-hero-actions">
            <button
              className="lmlt-gradient-button"
              onClick={() =>
                void (player.activeTrack?.id === track.id
                  ? player.togglePlayback()
                  : player.playTrack(track))
              }
            >
              {isPlaying ? <FiPause /> : <FiPlay />}{' '}
              {isPlaying ? 'Pause' : 'Play'}
            </button>
            <MusicShareMenu track={track} />
          </div>
          {preview && (
            <p className="lmlt-status neutral">
              This is a labeled layout preview. No live music or engagement
              counts are being claimed.
            </p>
          )}
        </div>
      </article>
      <section className="lmlt-section lmlt-song-details-grid">
        <div>
          <span>Source</span>
          <b>{track.source.replace('_', ' ')}</b>
        </div>
        <div>
          <span>Genre</span>
          <b>{track.genre || 'Not supplied'}</b>
        </div>
        <div>
          <span>Explicit</span>
          <b>{track.explicit ? 'Yes' : 'No'}</b>
        </div>
        <div>
          <span>Availability</span>
          <b>{track.audioUrl ? 'Playable' : 'Metadata only'}</b>
        </div>
      </section>
    </div>
  );
}
