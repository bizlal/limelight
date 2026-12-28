import { API_ENDPOINTS } from './endpoints';
import type {
  ArtistSummary,
  DiscoveryPayload,
  MusicTrack,
  ProfileSummary,
} from './types';

export class CatalogApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'CatalogApiError';
    this.status = status;
  }
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(path, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!response.ok) {
    throw new CatalogApiError(
      `Request failed (${response.status})`,
      response.status
    );
  }
  return response.json() as Promise<T>;
}

export const catalogApi = {
  discovery: (signal?: AbortSignal) =>
    getJson<DiscoveryPayload>(API_ENDPOINTS.discovery, signal),
  search: (query: string, signal?: AbortSignal) =>
    getJson<{ tracks: MusicTrack[]; artists: ArtistSummary[] }>(
      `${API_ENDPOINTS.musicSearch}?q=${encodeURIComponent(query)}`,
      signal
    ),
  track: (trackId: string, signal?: AbortSignal) =>
    getJson<MusicTrack>(API_ENDPOINTS.track(trackId), signal),
  artist: (artistId: string, signal?: AbortSignal) =>
    getJson<ArtistSummary & { tracks?: MusicTrack[] }>(
      API_ENDPOINTS.artist(artistId),
      signal
    ),
  profile: (handle: string, signal?: AbortSignal) =>
    getJson<ProfileSummary>(API_ENDPOINTS.profile(handle), signal),
};
