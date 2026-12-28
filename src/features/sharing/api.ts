import { authenticatedJson } from '../auth/authenticatedFetch';

const SHARE_TRACK_PATH = '/api/v1/shares/tracks';
const SHARE_NEARBY_PATH = '/api/v1/shares/nearby';
const APPLE_SHARE_PATH = '/api/v1/music/apple/share';

export interface ShareConfirmation {
  id: string;
  uid: string;
  trackId: string;
  caption: string | null;
  shareCount: number;
  firstSharedAt: string;
  lastSharedAt: string;
}

export interface AppleMusicPreparation {
  trackId: string;
  artistAttribution: 'resolved' | 'unresolved';
  dspLinks: string[];
}

export interface NearbyTrack {
  id: string;
  title: string;
  artist: { id: string; handle: string; name: string; imageUrl?: string };
  artworkUrl?: string;
  audioUrl: string;
  genre?: string;
  locationLabel?: string;
  source: 'limelight';
  explicit: boolean;
  distanceKm: number;
  rankedAt: string;
}

export async function shareTrack(
  input: { trackId: string; caption?: string | null },
  options: { idToken?: string; signal?: AbortSignal } = {}
) {
  return authenticatedJson<ShareConfirmation>(
    SHARE_TRACK_PATH,
    { trackId: input.trackId, caption: input.caption ?? null },
    options.idToken,
    options.signal
  );
}

export async function publishShareNearby(
  input: {
    shareId: string;
    trackId: string;
    lat: number;
    lng: number;
    consent: true;
  },
  options: { idToken?: string; signal?: AbortSignal } = {}
) {
  return authenticatedJson<ShareConfirmation>(
    SHARE_NEARBY_PATH,
    input,
    options.idToken,
    options.signal
  );
}

export async function loadNearbyDiscovery(
  input: { lat: number; lng: number; radiusKm: number },
  options: { idToken?: string; signal?: AbortSignal } = {}
) {
  return authenticatedJson<{
    tracks: NearbyTrack[];
    radiusKm: number;
    source: 'nearby';
  }>('/api/v1/discovery/nearby', input, options.idToken, options.signal);
}

export async function prepareAppleMusicTrack(
  songId: string,
  options: { idToken?: string; signal?: AbortSignal } = {}
) {
  return authenticatedJson<AppleMusicPreparation>(
    APPLE_SHARE_PATH,
    { songId },
    options.idToken,
    options.signal
  );
}

export async function shareAppleMusicSong(
  input: { songId: string; caption?: string | null },
  options: { idToken?: string; signal?: AbortSignal } = {}
) {
  const prepared = await prepareAppleMusicTrack(input.songId, options);
  const share = await shareTrack(
    { trackId: prepared.trackId, caption: input.caption },
    options
  );
  return { prepared, share };
}
