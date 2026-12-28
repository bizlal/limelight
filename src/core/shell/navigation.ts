export const PRIMARY_NAVIGATION = [
  { label: 'Discover', href: '/' },
  { label: 'Library', href: '/library' },
  { label: 'Top Charts', href: '/top-charts' },
  { label: 'Playlist', href: '/liked-songs' },
] as const;

export const MOBILE_NAVIGATION = [
  ...PRIMARY_NAVIGATION,
  { label: 'Top Artists', href: '/top-artists' },
  { label: 'Around You', href: '/around-you' },
  { label: 'Share Music', href: '/upload-track' },
] as const;
