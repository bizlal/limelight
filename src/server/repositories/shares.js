const { ApiError } = require('../http/errors');
const {
  coordinate,
  optionalCaption,
  positiveInteger,
  uuid,
} = require('../http/validation');
const { invokeRpc } = require('../supabase/http');

function timestamp(value) {
  if (typeof value !== 'string') throw invalidConfirmation();
  const parsed = new Date(value);
  if (
    !Number.isFinite(parsed.getTime()) ||
    parsed.getTime() > Date.now() + 60_000
  ) {
    throw invalidConfirmation();
  }
  return parsed.toISOString();
}

function invalidConfirmation() {
  return new ApiError({
    code: 'invalid_contract',
    message: 'The share service returned an invalid confirmation.',
    status: 503,
    retryable: true,
  });
}

function confirmedShare(value, identity, expectedTrackId) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw invalidConfirmation();
  }
  if (value.uid !== identity.uid || value.track_id !== expectedTrackId) {
    throw invalidConfirmation();
  }
  const firstSharedAt = timestamp(value.first_shared_at, 'first_shared_at');
  const lastSharedAt = timestamp(value.last_shared_at, 'last_shared_at');
  if (Date.parse(firstSharedAt) > Date.parse(lastSharedAt)) {
    throw invalidConfirmation();
  }
  return {
    id: uuid(value.id, 'share id'),
    uid: identity.uid,
    trackId: expectedTrackId,
    caption:
      value.caption === null || value.caption === undefined
        ? null
        : optionalCaption(value.caption),
    shareCount: positiveInteger(
      value.share_count,
      'share count',
      2_147_483_647
    ),
    firstSharedAt,
    lastSharedAt,
  };
}

async function ensureTrackShared({ identity, trackId, caption }) {
  const canonicalTrackId = uuid(trackId, 'track id');
  const result = await invokeRpc(
    'ensure_uploaded_track_shared',
    {
      p_track_id: canonicalTrackId,
      p_caption: optionalCaption(caption),
    },
    { identity }
  );
  return confirmedShare(result, identity, canonicalTrackId);
}

async function publishShareNearby({
  identity,
  shareId,
  trackId,
  lat,
  lng,
  consent,
}) {
  if (consent !== true) {
    throw new ApiError({
      code: 'consent_required',
      message: 'Choose Nearby before sharing your location.',
      status: 400,
    });
  }
  const canonicalShareId = uuid(shareId, 'share id');
  const canonicalTrackId = uuid(trackId, 'track id');
  const result = await invokeRpc(
    'publish_share_to_nearby',
    {
      p_share_id: canonicalShareId,
      p_track_id: canonicalTrackId,
      p_lat: coordinate(lat, 'latitude', -90, 90),
      p_lng: coordinate(lng, 'longitude', -180, 180),
    },
    { identity }
  );
  const confirmed = confirmedShare(result, identity, canonicalTrackId);
  if (confirmed.id !== canonicalShareId) throw invalidConfirmation();
  return confirmed;
}

module.exports = {
  confirmedShare,
  ensureTrackShared,
  publishShareNearby,
};
