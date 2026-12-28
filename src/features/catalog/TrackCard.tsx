import Link from 'next/link';
import { FiPause, FiPlay } from 'react-icons/fi';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';
import { usePlayback } from '../playback/PlaybackProvider';
import { MusicShareMenu } from '../social/MusicShareMenu';
import type { MusicTrack } from './types';

export function TrackCard({
  track,
  queue,
}: {
  track: MusicTrack;
  queue: MusicTrack[];
}) {
  const player = usePlayback();
  const isActive = player.activeTrack?.id === track.id;
  const toggle = () =>
    isActive ? player.togglePlayback() : player.playTrack(track, queue);
  const artistTarget = track.artist.discognizerId
    ? `/r/${encodeURIComponent(track.artist.discognizerId)}`
    : track.source !== 'apple_music'
    ? `/artists/${encodeURIComponent(track.artist.id)}`
    : null;
  return (
    <article className="lmlt-track-card">
      <div className="lmlt-track-art">
        <img
          src={track.artworkUrl || '/limelight/lmlt.jpg'}
          alt={`${track.title} artwork`}
        />
        {track.source === 'preview' && <PreviewBadge />}
        <button
          onClick={() => void toggle()}
          aria-label={`${isActive && player.isPlaying ? 'Pause' : 'Play'} ${
            track.title
          }`}
        >
          {isActive && player.isPlaying ? <FiPause /> : <FiPlay />}
        </button>
      </div>
      <div className="lmlt-track-card-copy">
        <div>
          {track.source === 'apple_music' ? (
            <span className="lmlt-track-title">{track.title}</span>
          ) : (
            <Link href={`/songs/${encodeURIComponent(track.id)}`}>
              {track.title}
            </Link>
          )}
          {artistTarget ? (
            <Link href={artistTarget}>{track.artist.name}</Link>
          ) : (
            <span className="lmlt-artist-share-only">
              {track.artist.name} · Apple Music
            </span>
          )}
        </div>
        <MusicShareMenu track={track} compact />
      </div>
      <div className="lmlt-track-meta">
        <span>{track.genre || 'Music'}</span>
        <span>{track.locationLabel || 'Limelight'}</span>
      </div>
    </article>
  );
}
