export type MusicSource = 'limelight' | 'apple_music' | 'audius' | 'preview';

export interface ArtistSummary {
  id: string;
  handle: string;
  name: string;
  imageUrl?: string;
  bio?: string;
  verified?: boolean;
  genres?: string[];
  source?: 'limelight' | 'apple_music' | 'preview';
  discognizerId?: string;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: ArtistSummary;
  artworkUrl?: string;
  audioUrl?: string;
  durationSeconds?: number;
  genre?: string;
  locationLabel?: string;
  source: MusicSource;
  explicit?: boolean;
}

export interface DiscoveryPayload {
  tracks: MusicTrack[];
  artists: ArtistSummary[];
  recentlyPlayed: MusicTrack[];
  source: 'live' | 'preview';
}

export interface ProfileSummary {
  handle: string;
  displayName: string;
  description?: string;
  website?: string;
  joinedLabel?: string;
  avatarUrl?: string;
  headerUrl?: string;
  verified?: boolean;
  roles: Array<'Artist' | 'Producer' | 'Music Fan'>;
  label?: string;
  followers: number;
  following: number;
  releases: number;
  lmltBalance?: string;
  socialLinks?: Partial<
    Record<
      'spotify' | 'appleMusic' | 'youtube' | 'instagram' | 'x' | 'tiktok',
      string
    >
  >;
  releasesList?: MusicTrack[];
  visibility?: Partial<
    Record<
      'wall' | 'vesting' | 'releases' | 'collectibles' | 'repost' | 'likes',
      boolean
    >
  >;
  viewer?: {
    canManage: boolean;
    canPost: boolean;
  };
}
