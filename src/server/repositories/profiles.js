const { ApiError } = require('../http/errors');
const { handle } = require('../http/validation');
const { countResource, readResource } = require('../supabase/http');
const { FEED_PROJECTION, mapRows, trustedUrl } = require('./catalog');

const PROFILE_PROJECTION = [
  'id',
  'firebase_uid',
  'username',
  'display_name',
  'artist_name',
  'roles',
  'primary_genre',
  'avatar_url',
  'bio',
  'links',
  'apple_music_artist_id',
  'apple_music_artist_name',
  'artist_image_url',
  'apple_music_url',
  'apple_music_artist_artwork_url',
  'apple_music_linked_at',
  'hometown',
  'joined_at',
  'created_at',
].join(',');

function publicLink(value) {
  if (typeof value !== 'string' || value.length > 2048) return undefined;
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.hostname === 'localhost' ||
      url.hostname.endsWith('.local')
    ) {
      return undefined;
    }
    return url.toString();
  } catch (_) {
    return undefined;
  }
}

function displayRoles(value) {
  const raw = Array.isArray(value) ? value : [];
  const roles = [];
  if (raw.includes('artist')) roles.push('Artist');
  if (raw.includes('producer') || raw.includes('dj')) roles.push('Producer');
  if (!roles.length || raw.includes('fan') || raw.includes('music_page')) {
    roles.push('Music Fan');
  }
  return [...new Set(roles)];
}

function socialLinks(links, appleMusicUrl) {
  const raw =
    links && typeof links === 'object' && !Array.isArray(links) ? links : {};
  const values = {
    spotify: publicLink(raw.spotify),
    appleMusic: publicLink(appleMusicUrl || raw.apple_music || raw.appleMusic),
    youtube: publicLink(raw.youtube),
    instagram: publicLink(raw.instagram),
    x: publicLink(raw.x || raw.twitter),
    tiktok: publicLink(raw.tiktok),
  };
  return Object.fromEntries(
    Object.entries(values).filter(([, value]) => value)
  );
}

function joinedLabel(value) {
  if (typeof value !== 'string') return undefined;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.getTime() > Date.now()) {
    return undefined;
  }
  return `Joined ${date.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })}`;
}

async function profileByHandle(rawHandle) {
  const username = handle(rawHandle);
  const profileParams = new URLSearchParams({
    select: PROFILE_PROJECTION,
    username: `eq.${username}`,
    limit: '1',
  });
  const rows = await readResource('profiles', profileParams);
  if (!Array.isArray(rows)) throw profileUnavailable();
  const row = rows[0];
  if (!row) {
    throw new ApiError({
      code: 'not_found',
      message: 'This profile was not found.',
      status: 404,
    });
  }
  if (
    typeof row.id !== 'string' ||
    typeof row.firebase_uid !== 'string' ||
    typeof row.username !== 'string'
  ) {
    throw profileUnavailable();
  }

  const followerParams = new URLSearchParams({
    select: 'id',
    followee_uid: `eq.${row.firebase_uid}`,
  });
  const followingParams = new URLSearchParams({
    select: 'id',
    follower_uid: `eq.${row.firebase_uid}`,
  });
  const releaseCountParams = new URLSearchParams({
    select: 'release:releases!inner(id)',
    profile_id: `eq.${row.id}`,
    'release.is_public': 'eq.true',
  });
  const feedParams = new URLSearchParams({
    select: FEED_PROJECTION,
    artist_profile_id: `eq.${row.id}`,
    order: 'last_shared_at.desc',
    limit: '60',
  });
  const [followers, following, releases, feed] = await Promise.all([
    countResource('follows', followerParams),
    countResource('follows', followingParams),
    countResource('release_contributors', releaseCountParams),
    readResource('feed_items', feedParams),
  ]);

  const links = row.links && typeof row.links === 'object' ? row.links : {};
  const website = publicLink(links.website);
  return {
    handle: row.username,
    displayName:
      row.display_name ||
      row.artist_name ||
      row.apple_music_artist_name ||
      row.username,
    description:
      typeof row.bio === 'string' ? row.bio.slice(0, 1000) : undefined,
    website,
    joinedLabel: joinedLabel(row.joined_at || row.created_at),
    avatarUrl: trustedUrl(
      row.avatar_url ||
        row.artist_image_url ||
        row.apple_music_artist_artwork_url,
      'artwork'
    ),
    verified: false,
    roles: displayRoles(row.roles),
    followers,
    following,
    releases,
    socialLinks: socialLinks(links, row.apple_music_url),
    releasesList: mapRows(feed),
  };
}

function profileUnavailable() {
  return new ApiError({
    code: 'invalid_contract',
    message: 'The profile service returned an invalid response.',
    status: 503,
    retryable: true,
  });
}

module.exports = { PROFILE_PROJECTION, profileByHandle };
