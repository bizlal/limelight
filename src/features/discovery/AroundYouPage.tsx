import { useState } from 'react';
import { FiMapPin } from 'react-icons/fi';
import { PREVIEW_TRACKS } from '../catalog/previewData';
import { TrackCard } from '../catalog/TrackCard';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';

export function AroundYouPage() {
  const [locationState, setLocationState] = useState<
    'idle' | 'loading' | 'allowed' | 'denied'
  >('idle');
  const askForLocation = () => {
    if (!navigator.geolocation) {
      setLocationState('denied');
      return;
    }
    setLocationState('loading');
    navigator.geolocation.getCurrentPosition(
      () => setLocationState('allowed'),
      () => setLocationState('denied'),
      { timeout: 10_000, maximumAge: 60_000 }
    );
  };
  return (
    <div className="lmlt-page">
      <header className="lmlt-page-header">
        <span className="lmlt-eyebrow">
          <FiMapPin /> Nearby discovery
        </span>
        <h1>Music around you</h1>
        <p>
          Location is requested only after you choose to use Nearby. It is never
          inferred from a normal share.
        </p>
        <button
          className="lmlt-gradient-button"
          disabled={locationState === 'loading'}
          onClick={askForLocation}
        >
          <FiMapPin />{' '}
          {locationState === 'loading'
            ? 'Requesting…'
            : locationState === 'allowed'
            ? 'Location enabled'
            : 'Use my location'}
        </button>
        {locationState === 'denied' && (
          <p className="lmlt-status error" role="status">
            Location was not shared. You can keep discovering without it.
          </p>
        )}
      </header>
      <section className="lmlt-section">
        <div className="lmlt-section-heading">
          <div>
            <h2>
              {locationState === 'allowed'
                ? 'Nearby feed is ready to connect'
                : 'Top songs around you'}
            </h2>
            <p>
              The layout below is a non-location preview until the Nearby
              service returns published tracks.
            </p>
          </div>
          <PreviewBadge />
        </div>
        <div className="lmlt-card-grid">
          {PREVIEW_TRACKS.map((track) => (
            <TrackCard track={track} queue={PREVIEW_TRACKS} key={track.id} />
          ))}
        </div>
      </section>
    </div>
  );
}
