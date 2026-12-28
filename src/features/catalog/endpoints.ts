/**
 * Browser-facing API routes. Authentication is intentionally cookie/token based;
 * callers never send a user id that the server could mistake for authorization.
 */
export const API_ENDPOINTS = {
  discovery: '/api/v1/discovery',
  musicSearch: '/api/v1/music/search',
  track: (trackId: string) =>
    `/api/v1/music/tracks/${encodeURIComponent(trackId)}`,
  artist: (artistId: string) =>
    `/api/v1/music/artists/${encodeURIComponent(artistId)}`,
  profile: (handle: string) => `/api/v1/profiles/${encodeURIComponent(handle)}`,
  shareTrack: '/api/v1/shares/tracks',
  shareNearby: '/api/v1/shares/nearby',
  directMedia: '/api/v1/direct-media',
} as const;
