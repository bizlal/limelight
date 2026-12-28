import type {
  ArtistSummary,
  DiscoveryPayload,
  MusicTrack,
  ProfileSummary,
} from './types';

export const PREVIEW_ARTISTS: ArtistSummary[] = [
  {
    id: 'preview-artist-lumen',
    handle: 'lumen',
    name: 'Lumen',
    imageUrl: '/limelight/skyy.jpg',
    bio: 'Independent artist profile layout preview.',
    verified: true,
    genres: ['Alternative', 'R&B'],
    source: 'preview',
  },
  {
    id: 'preview-artist-orbit',
    handle: 'orbit',
    name: 'Orbit',
    imageUrl: '/limelight/profile-header.jpeg',
    bio: 'Producer profile layout preview.',
    genres: ['Electronic', 'Hip-Hop'],
    source: 'preview',
  },
  {
    id: 'preview-artist-echo',
    handle: 'echo',
    name: 'Echo',
    imageUrl: '/limelight/lmlt.jpg',
    bio: 'Music fan profile layout preview.',
    genres: ['Indie', 'Pop'],
    source: 'preview',
  },
];

export const PREVIEW_TRACKS: MusicTrack[] = [
  {
    id: 'preview-afterglow',
    title: 'Afterglow',
    artist: PREVIEW_ARTISTS[0],
    artworkUrl: '/limelight/skyy.jpg',
    durationSeconds: 212,
    genre: 'Alternative',
    locationLabel: 'Toronto, Canada',
    source: 'preview',
  },
  {
    id: 'preview-night-drive',
    title: 'Night Drive',
    artist: PREVIEW_ARTISTS[1],
    artworkUrl: '/limelight/profile-header.jpeg',
    durationSeconds: 188,
    genre: 'Electronic',
    locationLabel: 'Montreal, Canada',
    source: 'preview',
  },
  {
    id: 'preview-low-tide',
    title: 'Low Tide',
    artist: PREVIEW_ARTISTS[2],
    artworkUrl: '/limelight/lmlt.jpg',
    durationSeconds: 241,
    genre: 'Indie',
    locationLabel: 'Vancouver, Canada',
    source: 'preview',
  },
];

export const PREVIEW_DISCOVERY: DiscoveryPayload = {
  tracks: PREVIEW_TRACKS,
  artists: PREVIEW_ARTISTS,
  recentlyPlayed: PREVIEW_TRACKS.slice(0, 2),
  source: 'preview',
};

export function createPreviewProfile(handle: string): ProfileSummary {
  const safeHandle = handle.replace(/^@/, '').slice(0, 32) || 'listener';
  return {
    handle: safeHandle,
    displayName: safeHandle === 'listener' ? 'Limelight Listener' : safeHandle,
    description: 'Everybody just needs a second chance.',
    website: 'limelight-music.com',
    joinedLabel: 'Joined Limelight',
    avatarUrl: '/limelight/skyy.jpg',
    headerUrl: '/limelight/profile-header.jpeg',
    roles: ['Music Fan'],
    followers: 0,
    following: 0,
    releases: 0,
    lmltBalance: '—',
    releasesList: [],
  };
}
