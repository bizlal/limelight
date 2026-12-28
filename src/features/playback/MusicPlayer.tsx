import {
  FiPause,
  FiPlay,
  FiRewind,
  FiSkipForward,
  FiVolume2,
  FiX,
} from 'react-icons/fi';
import { usePlayback } from './PlaybackProvider';

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const minutes = Math.floor(seconds / 60);
  return `${minutes}:${Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')}`;
}

export function MusicPlayer() {
  const player = usePlayback();
  if (!player.activeTrack) return null;

  const duration = player.duration || player.activeTrack.durationSeconds || 0;
  const controlsDisabled = !player.activeTrack.audioUrl;
  return (
    <aside className="lmlt-player" aria-label="Music player">
      <div className="lmlt-player-track">
        <img
          src={player.activeTrack.artworkUrl || '/limelight/lmlt.jpg'}
          alt=""
        />
        <div>
          <strong>{player.activeTrack.title}</strong>
          <span>{player.activeTrack.artist.name}</span>
        </div>
      </div>
      <div className="lmlt-player-center">
        <div className="lmlt-player-controls">
          <button
            onClick={() => void player.previous()}
            disabled={player.queue.length < 2}
            aria-label="Previous track"
          >
            <FiRewind />
          </button>
          <button
            className="lmlt-player-play"
            onClick={() => void player.togglePlayback()}
            disabled={controlsDisabled}
            aria-label={player.isPlaying ? 'Pause' : 'Play'}
          >
            {player.isPlaying ? <FiPause /> : <FiPlay />}
          </button>
          <button
            onClick={() => void player.next()}
            disabled={player.queue.length < 2}
            aria-label="Next track"
          >
            <FiSkipForward />
          </button>
        </div>
        <div className="lmlt-player-progress">
          <span>{formatTime(player.currentTime)}</span>
          <input
            aria-label="Track position"
            disabled={controlsDisabled}
            max={Math.max(duration, 1)}
            min="0"
            onChange={(event) => player.seek(Number(event.target.value))}
            step="1"
            type="range"
            value={Math.min(player.currentTime, Math.max(duration, 1))}
          />
          <span>{formatTime(duration)}</span>
        </div>
        {player.unavailableReason && (
          <p className="lmlt-player-note" role="status">
            {player.unavailableReason}
          </p>
        )}
      </div>
      <div className="lmlt-player-volume">
        <FiVolume2 aria-hidden="true" />
        <input
          aria-label="Volume"
          min="0"
          max="1"
          step="0.05"
          type="range"
          value={player.volume}
          onChange={(event) => player.setVolume(Number(event.target.value))}
        />
        <button onClick={player.close} aria-label="Close player">
          <FiX />
        </button>
      </div>
    </aside>
  );
}
