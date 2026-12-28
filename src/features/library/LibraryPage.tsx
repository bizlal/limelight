import Link from 'next/link';
import {
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiSearch,
} from 'react-icons/fi';
import { PREVIEW_TRACKS } from '../catalog/previewData';
import { TrackCard } from '../catalog/TrackCard';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';

export function LibraryPage() {
  return (
    <div className="lmlt-page">
      <header className="lmlt-library-header">
        <div>
          <button
            className="lmlt-icon-button"
            onClick={() => history.back()}
            aria-label="Back"
          >
            <FiChevronLeft />
          </button>
          <button
            className="lmlt-icon-button"
            onClick={() => history.forward()}
            aria-label="Forward"
          >
            <FiChevronRight />
          </button>
          <h1>Your library</h1>
        </div>
        <div className="lmlt-library-tools">
          <label>
            <FiSearch />
            <span className="lmlt-sr-only">Search your library</span>
            <input placeholder="Search your library" />
          </label>
          <button className="lmlt-gradient-button" disabled>
            <FiPlus /> Create playlist
          </button>
        </div>
      </header>
      <div className="lmlt-library-summary">
        <Link href="/liked-songs">
          <span>Collection</span>
          <h2>Liked songs</h2>
          <p>0 songs</p>
        </Link>
        <div>
          <span>Listening history</span>
          <h2>Your top stream</h2>
          <p>Sign in to see account-scoped history.</p>
        </div>
      </div>
      <section className="lmlt-section">
        <div className="lmlt-section-heading">
          <div>
            <span className="lmlt-eyebrow">While your library grows</span>
            <h2>Discovery preview</h2>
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
