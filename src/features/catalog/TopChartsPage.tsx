import { FiMoreHorizontal, FiPlay } from 'react-icons/fi';
import { PREVIEW_TRACKS } from './previewData';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';
import { usePlayback } from '../playback/PlaybackProvider';
import { MusicShareMenu } from '../social/MusicShareMenu';

function duration(seconds = 0) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

export function TopChartsPage() {
  const player = usePlayback();
  return (
    <div className="lmlt-page lmlt-charts-page">
      <section className="lmlt-chart-hero">
        <img src="/limelight/profile-header.jpeg" alt="" />
        <div>
          <span>Trending preview</span>
          <h1>Limelight charts</h1>
          <p>Music moving through the community.</p>
        </div>
        <PreviewBadge />
      </section>
      <div className="lmlt-section-heading">
        <div>
          <span className="lmlt-eyebrow">Chart</span>
          <h2>Top tracks</h2>
          <p>Live ranking data is not connected in this environment.</p>
        </div>
        <div className="lmlt-heading-actions">
          <button
            className="lmlt-gradient-button"
            onClick={() =>
              void player.playTrack(PREVIEW_TRACKS[0], PREVIEW_TRACKS)
            }
          >
            <FiPlay /> Preview all
          </button>
          <button className="lmlt-icon-button" aria-label="More chart options">
            <FiMoreHorizontal />
          </button>
        </div>
      </div>
      <div
        className="lmlt-track-table"
        role="table"
        aria-label="Preview top tracks"
      >
        <div className="lmlt-track-table-head" role="row">
          <span>#</span>
          <span>Title</span>
          <span>Genre</span>
          <span>Location</span>
          <span>Time</span>
          <span className="lmlt-sr-only">Actions</span>
        </div>
        {PREVIEW_TRACKS.map((track, index) => (
          <div className="lmlt-track-table-row" role="row" key={track.id}>
            <span>{index + 1}</span>
            <span className="lmlt-table-title">
              <img src={track.artworkUrl} alt="" />
              <span>
                <b>{track.title}</b>
                <small>{track.artist.name}</small>
              </span>
            </span>
            <span>{track.genre}</span>
            <span>{track.locationLabel}</span>
            <span>{duration(track.durationSeconds)}</span>
            <MusicShareMenu track={track} compact />
          </div>
        ))}
      </div>
    </div>
  );
}
