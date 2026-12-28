const { ApiError } = require('../http/errors');
const { query, uuid } = require('../http/validation');
const { invokeFunction } = require('../supabase/http');

const SONG_ID = /^\d{1,32}$/;
const DSP_LINK_KEYS = new Set([
  'spotify',
  'youtube_music',
  'deezer',
  'tidal',
  'amazon_music',
  'soundcloud',
  'audiomack',
  'bandcamp',
]);

function appleArtwork(value) {
  if (typeof value !== 'string' || value.length > 2048) return undefined;
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      !/^[a-z0-9-]+\.mzstatic\.com$/i.test(url.hostname)
    ) {
      return undefined;
    }
    return url.toString();
  } catch (_) {
    return undefined;
  }
}

function applePreview(value) {
  if (typeof value !== 'string' || value.length > 2048) return undefined;
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'audio-ssl.itunes.apple.com' ||
      url.username ||
      url.password ||
      url.port ||
      !/\.(mp3|m4a|wav)$/i.test(url.pathname)
    ) {
      return undefined;
    }
    return url.toString();
  } catch (_) {
    return undefined;
  }
}

function appleCatalogUrl(value) {
  if (typeof value !== 'string' || value.length > 2048) return undefined;
  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:' ||
      url.hostname !== 'music.apple.com' ||
      url.username ||
      url.password ||
      url.port
    ) {
      return undefined;
    }
    return url.toString();
  } catch (_) {
    return undefined;
  }
}

function mapSong(song) {
  if (
    !song ||
    typeof song !== 'object' ||
    !SONG_ID.test(song.id) ||
    typeof song.title !== 'string' ||
    typeof song.artistName !== 'string'
  ) {
    return null;
  }
  const handle = song.artistName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
  return {
    id: song.id,
    title: song.title.trim().slice(0, 300),
    artist: {
      id: `apple:${song.artistName.trim().slice(0, 200)}`,
      handle: handle || 'apple-music',
      name: song.artistName.trim().slice(0, 200),
    },
    artworkUrl: appleArtwork(song.artworkUrl),
    audioUrl: applePreview(song.previewUrl),
    durationSeconds: Number.isFinite(song.durationMs)
      ? Math.max(0, Math.round(song.durationMs / 1000))
      : undefined,
    genre: Array.isArray(song.genreNames)
      ? song.genreNames.find((value) => typeof value === 'string')
      : undefined,
    source: 'apple_music',
    explicit: song.contentRating === 'explicit',
    appleMusic: {
      songId: song.id,
      albumName:
        typeof song.albumName === 'string'
          ? song.albumName.slice(0, 300)
          : null,
    },
  };
}

function mapArtist(artist) {
  if (
    !artist ||
    typeof artist !== 'object' ||
    !/^\d{1,20}$/.test(artist.id) ||
    typeof artist.name !== 'string'
  ) {
    return null;
  }
  const name = artist.name.trim().slice(0, 200);
  return {
    id: artist.id,
    handle:
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '')
        .slice(0, 48) || 'apple-music',
    name,
    imageUrl: appleArtwork(artist.artworkUrl),
  };
}

function mapAlbum(album) {
  if (
    !album ||
    typeof album !== 'object' ||
    !/^\d{1,32}$/.test(album.appleMusicId) ||
    typeof album.title !== 'string' ||
    typeof album.artistName !== 'string'
  ) {
    return null;
  }
  return {
    id: album.appleMusicId,
    title: album.title.trim().slice(0, 300),
    artistName: album.artistName.trim().slice(0, 200),
    artworkUrl: appleArtwork(album.artworkUrl),
    releaseDate:
      typeof album.releaseDate === 'string'
        ? album.releaseDate.slice(0, 32)
        : undefined,
    trackCount: Number.isSafeInteger(album.trackCount)
      ? Math.max(0, Math.min(999, album.trackCount))
      : 0,
    isSingle: album.isSingle === true,
    url: appleCatalogUrl(album.url),
    genres: Array.isArray(album.genreNames)
      ? album.genreNames
          .filter((value) => typeof value === 'string')
          .slice(0, 20)
          .map((value) => value.slice(0, 100))
      : [],
  };
}

async function searchAppleMusic({ term, type = 'songs' }) {
  const searchType = ['songs', 'artists', 'albums'].includes(type)
    ? type
    : 'songs';
  const result = await invokeFunction(
    'apple-music-search',
    {
      artistName: query(term),
      searchType,
      storefront: 'us',
    },
    { catalog: true }
  );
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new ApiError({
      code: 'invalid_contract',
      message: 'Apple Music returned an invalid response.',
      status: 503,
      retryable: true,
    });
  }
  return {
    tracks: Array.isArray(result.songs)
      ? result.songs.map(mapSong).filter(Boolean).slice(0, 25)
      : [],
    artists: Array.isArray(result.artists)
      ? result.artists.map(mapArtist).filter(Boolean).slice(0, 5)
      : [],
    ...(searchType === 'albums' && Array.isArray(result.albums)
      ? { albums: result.albums.map(mapAlbum).filter(Boolean).slice(0, 25) }
      : {}),
  };
}

async function prepareAppleMusicShare({ identity, songId }) {
  if (typeof songId !== 'string' || !SONG_ID.test(songId)) {
    throw new ApiError({
      code: 'invalid_request',
      message: 'A valid Apple Music song is required.',
      status: 400,
    });
  }
  const result = await invokeFunction(
    'apple-music-share',
    { songId, storefront: 'us' },
    { identity }
  );
  if (
    !result ||
    typeof result !== 'object' ||
    Array.isArray(result) ||
    Object.keys(result).length !== 3 ||
    !['trackId', 'artistAttribution', 'dspLinks'].every((key) =>
      Object.hasOwn(result, key)
    ) ||
    typeof result.trackId !== 'string' ||
    !['resolved', 'unresolved'].includes(result.artistAttribution) ||
    !Array.isArray(result.dspLinks) ||
    result.dspLinks.some(
      (value) => typeof value !== 'string' || !DSP_LINK_KEYS.has(value)
    ) ||
    new Set(result.dspLinks).size !== result.dspLinks.length
  ) {
    throw new ApiError({
      code: 'invalid_contract',
      message: 'Apple Music did not return a playable track.',
      status: 503,
      retryable: true,
    });
  }
  return {
    trackId: uuid(result.trackId, 'track id'),
    artistAttribution: result.artistAttribution,
    dspLinks: result.dspLinks,
  };
}

module.exports = {
  SONG_ID,
  prepareAppleMusicShare,
  searchAppleMusic,
};
