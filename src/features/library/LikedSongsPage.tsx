import Link from 'next/link';
import { EmptyState } from '../../shared/ui/AsyncState';

export function LikedSongsPage() {
  return (
    <div className="lmlt-page">
      <header className="lmlt-page-header lmlt-liked-header">
        <span className="lmlt-eyebrow">Your collection</span>
        <h1>Liked songs</h1>
        <p>
          Your likes are account-scoped and are never exposed as someone
          else&rsquo;s collection.
        </p>
      </header>
      <EmptyState
        title="You haven&rsquo;t liked any songs yet"
        message="Tap the heart on a live track to keep it here."
        action={
          <Link className="lmlt-gradient-button" href="/">
            Discover songs
          </Link>
        }
      />
    </div>
  );
}
