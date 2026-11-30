/**
 * Retourne l'URL de base normalisée de l'API backend.
 * Gère aussi le format d'hôte nu injecté par Render (`fromService: property: host`).
 */
export function getApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000')
    .trim()
    .replace(/\/+$/, '');

  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }

  const isLocal = raw.startsWith('localhost') || raw.startsWith('127.0.0.1');
  return `${isLocal ? 'http' : 'https'}://${raw}`;
}
