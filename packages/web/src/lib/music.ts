export const OFFICIAL_GENRES = [
  'Afrobeats',
  'Afro-Rap',
  'Mandingue',
  'Coupé-Décalé',
  'Hip-Hop Africain',
  'Reggae',
  'Gospel',
  'Traditionnel',
  'Tradi-moderne',
  'Zouglou',
  'Amapiano',
  'R&B / Soul',
  'Autre',
] as const;

export const FORBIDDEN_STREAMING_DOMAINS = [
  'spotify.com',
  'open.spotify',
  'boomplay.com',
  'audiomack.com',
  'deezer.com',
  'music.apple.com',
  'tidal.com',
  'soundcloud.com',
];

export function hasForbiddenStreamingLink(url: string): boolean {
  const lower = url.trim().toLowerCase();
  return FORBIDDEN_STREAMING_DOMAINS.some((domain) => lower.includes(domain));
}
