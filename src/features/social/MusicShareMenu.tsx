import { useState } from 'react';
import { FiCheck, FiCopy, FiMapPin, FiSend, FiShare2 } from 'react-icons/fi';
import type { MusicTrack } from '../catalog/types';
import { ModalDrawer } from '../../shared/ui/ModalDrawer';
import {
  publishShareNearby,
  shareAppleMusicSong,
  shareTrack,
  type ShareConfirmation,
} from '../sharing/api';

type ShareStatus = {
  tone: 'neutral' | 'success' | 'error';
  message: string;
} | null;

async function publishCanonicalTrack(
  track: MusicTrack
): Promise<{ trackId: string; share: ShareConfirmation }> {
  if (track.source === 'apple_music') {
    const result = await shareAppleMusicSong({ songId: track.id });
    return { trackId: result.prepared.trackId, share: result.share };
  }
  if (track.source !== 'limelight')
    throw new Error('This source cannot be published to Limelight yet.');
  const share = await shareTrack({ trackId: track.id });
  return { trackId: track.id, share };
}

function publicTrackUrl(track: MusicTrack) {
  if (track.source === 'apple_music' && /^\d{1,32}$/.test(track.id)) {
    return `https://music.apple.com/us/song/${encodeURIComponent(track.id)}`;
  }
  if (typeof window === 'undefined')
    return `/songs/${encodeURIComponent(track.id)}`;
  return new URL(
    `/songs/${encodeURIComponent(track.id)}`,
    window.location.origin
  ).toString();
}

export function MusicShareMenu({
  track,
  compact = false,
}: {
  track: MusicTrack;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<ShareStatus>(null);
  const [nearbyConsent, setNearbyConsent] = useState(false);
  const [working, setWorking] = useState(false);

  const shareLink = async () => {
    const url = publicTrackUrl(track);
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${track.title} by ${track.artist.name}`,
          text: 'Listen on Limelight',
          url,
        });
      } else {
        await navigator.clipboard.writeText(url);
        setStatus({ tone: 'success', message: 'Track link copied.' });
      }
    } catch (error) {
      if ((error as DOMException)?.name !== 'AbortError')
        setStatus({ tone: 'error', message: 'Could not share this link.' });
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicTrackUrl(track));
      setStatus({ tone: 'success', message: 'Track link copied.' });
    } catch {
      setStatus({ tone: 'error', message: 'Clipboard access is unavailable.' });
    }
  };

  const publish = async () => {
    setWorking(true);
    setStatus({ tone: 'neutral', message: 'Publishing…' });
    try {
      await publishCanonicalTrack(track);
      setStatus({
        tone: 'success',
        message: 'Shared to your Limelight profile.',
      });
    } catch (error) {
      setStatus({
        tone: 'error',
        message: error instanceof Error ? error.message : 'Share failed.',
      });
    } finally {
      setWorking(false);
    }
  };

  const publishNearby = async () => {
    if (!nearbyConsent) {
      setStatus({ tone: 'error', message: 'Confirm location sharing first.' });
      return;
    }
    if (!navigator.geolocation) {
      setStatus({
        tone: 'error',
        message: 'Location is not available in this browser.',
      });
      return;
    }
    setWorking(true);
    setStatus({ tone: 'neutral', message: 'Requesting your location…' });
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const published = await publishCanonicalTrack(track);
          await publishShareNearby({
            shareId: published.share.id,
            trackId: published.trackId,
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            consent: true,
          });
          setStatus({
            tone: 'success',
            message: 'Shared nearby with this location.',
          });
        } catch (error) {
          setStatus({
            tone: 'error',
            message:
              error instanceof Error ? error.message : 'Nearby share failed.',
          });
        } finally {
          setWorking(false);
        }
      },
      () => {
        setStatus({
          tone: 'error',
          message: 'Location permission was not granted.',
        });
        setWorking(false);
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 10_000 }
    );
  };

  return (
    <>
      <button
        className={compact ? 'lmlt-card-action' : 'lmlt-secondary-button'}
        onClick={() => setOpen(true)}
        aria-label={`Share ${track.title}`}
        type="button"
      >
        <FiShare2 aria-hidden="true" />
        {compact ? null : ' Share'}
      </button>
      <ModalDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={`Share ${track.title}`}
      >
        <p className="lmlt-modal-intro">
          Send a public listening link, publish once to your profile, or
          explicitly opt in to a location-based Nearby share.
        </p>
        <div className="lmlt-share-options">
          <button onClick={() => void shareLink()}>
            <FiShare2 />
            <span>
              <b>Share link</b>
              <small>Use your device share sheet</small>
            </span>
          </button>
          <button onClick={() => void copyLink()}>
            <FiCopy />
            <span>
              <b>Copy link</b>
              <small>No account required</small>
            </span>
          </button>
          <button
            disabled={
              working || !['limelight', 'apple_music'].includes(track.source)
            }
            onClick={() => void publish()}
          >
            <FiSend />
            <span>
              <b>Post to Limelight</b>
              <small>
                {track.source === 'apple_music'
                  ? 'Creates a trusted Apple Music share'
                  : 'Requires your signed-in music account'}
              </small>
            </span>
          </button>
        </div>
        <div className="lmlt-nearby-consent">
          <label>
            <input
              type="checkbox"
              checked={nearbyConsent}
              onChange={(event) => setNearbyConsent(event.target.checked)}
            />
            <span>
              <b>Share my current location for Nearby</b>
              <small>
                This is a separate, one-time action. Your location is never
                added to a normal share.
              </small>
            </span>
          </label>
          <button
            className="lmlt-secondary-button"
            disabled={
              !nearbyConsent ||
              working ||
              !['limelight', 'apple_music'].includes(track.source)
            }
            onClick={() => void publishNearby()}
          >
            <FiMapPin /> Share nearby
          </button>
        </div>
        {!['limelight', 'apple_music'].includes(track.source) && (
          <p className="lmlt-status neutral">
            This source cannot be published to Limelight yet.
          </p>
        )}
        {status && (
          <p className={`lmlt-status ${status.tone}`} role="status">
            {status.tone === 'success' && <FiCheck />} {status.message}
          </p>
        )}
      </ModalDrawer>
    </>
  );
}
