const { ApiError } = require('../http/errors');
const { UUID_PATTERN, coordinate, uuid } = require('../http/validation');
const { limelightSupabaseConfig } = require('../supabase/config');
const { invokeRpc, readResource } = require('../supabase/http');

const FEED_PROJECTION = [
  'last_shared_at',
  'sharer_profile_id',
  'sharer_username',
  'sharer_display_name',
  'sharer_avatar_url',
  'track_id',
  'track_title',
  'audio_url',
  'video_url',
  'primary_genre',
  'is_explicit',
  'release_artwork_url',
  'release_artist_name',
  'artist_profile_id',
  'artist_username',
  'artist_display_name',
  'artist_profile_artist_name',
  'artist_avatar_url',
  'artist_display',
  'track_origin_label',
].join(',');

function invalidCatalog() {
  return new ApiError({
    code: 'invalid_contract',
    message: 'The Limelight catalog returned an invalid response.',
    status: 503,
    retryable: true,
  });
}

function trustedUrl(value, purpose) {
  if (typeof value !== 'string' || value.length > 2048) return undefined;
  let url;
  try {
    url = new URL(value.trim());
  } catch (_) {
    return undefined;
  }
  if (
    url.protocol !== 'https:' ||
    url.username ||
    url.password ||
    url.port ||
    url.hash
  ) {
    return undefined;
  }

  const supabaseHost = new URL(limelightSupabaseConfig().url).hostname;
  const segments = url.pathname.split('/').filter(Boolean);
  const extensionAllowed =
    purpose === 'artwork'
      ? /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(url.pathname)
      : /\.(mp3|m4a|wav|mp4|mov)$/i.test(url.pathname);
  if (url.hostname === supabaseHost) {
    const buckets =
      purpose === 'artwork'
        ? new Set(['cover-art', 'avatars'])
        : new Set(['share-audio', 'share-video', 'generated-music']);
    const valid =
      segments.length >= 6 &&
      segments[0] === 'storage' &&
      segments[1] === 'v1' &&
      segments[2] === 'object' &&
      segments[3] === 'public' &&
      buckets.has(segments[4]) &&
      extensionAllowed;
    return valid ? url.toString() : undefined;
  }

  if (
    purpose === 'artwork' &&
    /^[a-z0-9-]+\.mzstatic\.com$/i.test(url.hostname) &&
    /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(url.pathname)
  ) {
    return url.toString();
  }
  if (
    purpose === 'media' &&
    url.hostname === 'audio-ssl.itunes.apple.com' &&
    /\.(mp3|m4a|wav)$/i.test(url.pathname)
  ) {
    return url.toString();
  }

  const firebaseBucket =
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
  if (firebaseBucket && url.hostname === 'firebasestorage.googleapis.com') {
    const valid =
      segments.length >= 5 &&
      segments[0] === 'v0' &&
      segments[1] === 'b' &&
      segments[2] === firebaseBucket &&
      segments[3] === 'o';
    return valid && extensionAllowed ? url.toString() : undefined;
  }
  if (
    firebaseBucket &&
    url.hostname === 'storage.googleapis.com' &&
    segments[0] === firebaseBucket &&
    segments.length >= 2 &&
    extensionAllowed
  ) {
    return url.toString();
  }
  return undefined;
}

function safeLabel(value, maximum = 160) {
  if (
    typeof value !== 'string' ||
    [...value].some((character) => {
      const codePoint = character.codePointAt(0);
      return codePoint < 0x20 || codePoint === 0x7f;
    })
  ) {
    return undefined;
  }
  const normalized = value.trim().replace(/\s+/g, ' ');
  if (!normalized || normalized.length > maximum) return undefined;
  return normalized;
}

function mapArtist(row) {
  const id = row.artist_profile_id || row.sharer_profile_id;
  const handle = row.artist_username || row.sharer_username;
  const name =
    row.artist_display ||
    row.artist_display_name ||
    row.artist_profile_artist_name ||
    row.release_artist_name ||
    row.sharer_display_name ||
    handle;
  const safeName = safeLabel(name, 200);
  if (
    typeof id !== 'string' ||
    !UUID_PATTERN.test(id) ||
    typeof handle !== 'string' ||
    !/^[a-z0-9][a-z0-9._-]{0,63}$/.test(handle) ||
    !safeName
  ) {
    return null;
  }
  return {
    id,
    handle,
    name: safeName,
    imageUrl: trustedUrl(
      row.artist_avatar_url || row.sharer_avatar_url,
      'artwork'
    ),
    genres: safeLabel(row.primary_genre, 100)
      ? [safeLabel(row.primary_genre, 100)]
      : undefined,
  };
}

function mapFeedRow(row) {
  const title = safeLabel(row?.track_title, 300);
  if (
    !row ||
    typeof row !== 'object' ||
    Array.isArray(row) ||
    typeof row.track_id !== 'string' ||
    !UUID_PATTERN.test(row.track_id) ||
    !title
  ) {
    return null;
  }
  const artist = mapArtist(row);
  if (!artist) return null;
  const audioUrl = trustedUrl(row.audio_url, 'media');
  const videoUrl = trustedUrl(row.video_url, 'media');
  if (!audioUrl && !videoUrl) return null;
  return {
    id: row.track_id,
    title,
    artist,
    artworkUrl: trustedUrl(row.release_artwork_url, 'artwork'),
    audioUrl: audioUrl || videoUrl,
    genre: safeLabel(row.primary_genre, 100),
    locationLabel: safeLabel(row.track_origin_label),
    source: 'limelight',
    explicit: row.is_explicit === true,
  };
}

function mapRows(payload) {
  if (!Array.isArray(payload)) throw invalidCatalog();
  return payload.map(mapFeedRow).filter(Boolean);
}

function feedParams({ limit, trackId, artistId, username }) {
  const params = new URLSearchParams({
    select: FEED_PROJECTION,
    order: 'last_shared_at.desc',
    limit: String(limit),
  });
  if (trackId) params.set('track_id', `eq.${trackId}`);
  if (artistId) params.set('artist_profile_id', `eq.${artistId}`);
  if (username) params.set('artist_username', `eq.${username}`);
  return params;
}

async function discovery() {
  const tracks = mapRows(
    await readResource('feed_items', feedParams({ limit: 36 }))
  );
  const artists = [];
  const seen = new Set();
  for (const track of tracks) {
    if (!seen.has(track.artist.id)) {
      seen.add(track.artist.id);
      artists.push(track.artist);
    }
  }
  return { tracks, artists, recentlyPlayed: [], source: 'live' };
}

function nearbyRadius(value) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 1 ||
    value > 1000
  ) {
    throw new ApiError({
      code: 'invalid_request',
      message: 'Choose a Nearby radius between 1 and 1000 km.',
      status: 400,
    });
  }
  return value;
}

function nearbyDistance(value) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value) ||
    value < 0.5 ||
    value > 1000 ||
    Math.round(value * 10) !== value * 10
  ) {
    throw invalidCatalog();
  }
  return value;
}

function nearbyRankedAt(value) {
  if (typeof value !== 'string') throw invalidCatalog();
  const parsed = new Date(value);
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.getTime() > Date.now() + 60_000
  ) {
    throw invalidCatalog();
  }
  return parsed.toISOString();
}

async function nearbyDiscovery({ identity, lat, lng, radiusKm }) {
  const latitude = coordinate(lat, 'latitude', -90, 90);
  const longitude = coordinate(lng, 'longitude', -180, 180);
  const radius = nearbyRadius(radiusKm);
  const result = await invokeRpc(
    'discovery_nearby_feed_page',
    {
      p_radius_km: radius,
      p_mode: 'nearby',
      p_limit: 36,
      p_allow_legacy_s3: false,
      p_allow_explicit: false,
      p_lat: latitude,
      p_lng: longitude,
      p_following_uid: null,
      p_genres: [],
      p_before: null,
      p_before_share_id: null,
      p_before_score: null,
      p_ranked_at: null,
    },
    { identity }
  );
  if (!Array.isArray(result)) throw invalidCatalog();
  const tracks = result.map((row) => {
    if (
      !row ||
      typeof row !== 'object' ||
      Array.isArray(row) ||
      !row.item ||
      typeof row.item !== 'object' ||
      Array.isArray(row.item) ||
      !Number.isSafeInteger(row.quality_score)
    ) {
      throw invalidCatalog();
    }
    const track = mapFeedRow(row.item);
    if (!track) throw invalidCatalog();
    return {
      ...track,
      distanceKm: nearbyDistance(row.distance_km),
      rankedAt: nearbyRankedAt(row.ranked_at),
    };
  });
  return { tracks, radiusKm: radius, source: 'nearby' };
}

async function trackById(trackId) {
  const id = uuid(trackId, 'track id');
  const tracks = mapRows(
    await readResource('feed_items', feedParams({ limit: 1, trackId: id }))
  );
  if (!tracks[0]) {
    throw new ApiError({
      code: 'not_found',
      message: 'This track is not available.',
      status: 404,
    });
  }
  return tracks[0];
}

async function artistById(artistId) {
  const id = uuid(artistId, 'artist id');
  const tracks = mapRows(
    await readResource('feed_items', feedParams({ limit: 60, artistId: id }))
  );
  if (!tracks[0]) {
    throw new ApiError({
      code: 'not_found',
      message: 'This artist is not available.',
      status: 404,
    });
  }
  return { ...tracks[0].artist, tracks };
}

module.exports = {
  FEED_PROJECTION,
  artistById,
  discovery,
  mapFeedRow,
  mapRows,
  nearbyDiscovery,
  trackById,
  trustedUrl,
};
