import Link from 'next/link';
import { FiCheckCircle } from 'react-icons/fi';
import type { ArtistSummary } from '../catalog/types';
import { PreviewBadge } from '../../shared/ui/PreviewBadge';

export function ArtistCard({
  artist,
  preview = false,
}: {
  artist: ArtistSummary;
  preview?: boolean;
}) {
  const content = (
    <>
      <div>
        <img src={artist.imageUrl || '/limelight/lmlt.jpg'} alt="" />
        {preview && <PreviewBadge />}
      </div>
      <span>
        <b>
          {artist.name}{' '}
          {artist.verified && <FiCheckCircle aria-label="Verified" />}
        </b>
        <small>
          {artist.source === 'apple_music'
            ? 'Apple Music · share-only'
            : `@${artist.handle}`}
        </small>
      </span>
    </>
  );
  if (artist.discognizerId)
    return (
      <Link
        className="lmlt-artist-card"
        href={`/r/${encodeURIComponent(artist.discognizerId)}`}
      >
        {content}
      </Link>
    );
  if (artist.source === 'apple_music')
    return (
      <div className="lmlt-artist-card lmlt-artist-card-static">{content}</div>
    );
  return (
    <Link
      className="lmlt-artist-card"
      href={`/artists/${encodeURIComponent(artist.id)}`}
    >
      {content}
    </Link>
  );
}
