import { Request } from 'express';

const ipGeoCache = new Map<string, { city: string | null; country: string | null }>();

export async function resolveRequestLocation(
  req: Request
): Promise<{ city: string | null; country: string | null }> {
  const bodyCity = typeof req.body?.city === 'string' ? req.body.city.trim() : '';
  const bodyCountry = typeof req.body?.country === 'string' ? req.body.country.trim() : '';
  if (bodyCity || bodyCountry) {
    return { city: bodyCity || null, country: bodyCountry || null };
  }

  const headerCity =
    (req.headers['x-vercel-ip-city'] as string) ||
    (req.headers['cf-ipcity'] as string) ||
    (req.headers['x-geo-city'] as string) ||
    '';
  const headerCountry =
    (req.headers['x-vercel-ip-country'] as string) ||
    (req.headers['cf-ipcountry'] as string) ||
    (req.headers['x-geo-country'] as string) ||
    '';

  if (headerCity || headerCountry) {
    return {
      city: headerCity ? decodeURIComponent(headerCity) : null,
      country: headerCountry || null,
    };
  }

  const rawForwarded = (req.headers['x-forwarded-for'] as string) || '';
  const ip = (rawForwarded.split(',')[0] || req.ip || '').replace('::ffff:', '').trim();
  if (
    !ip ||
    ip === '127.0.0.1' ||
    ip === '::1' ||
    ip.startsWith('10.') ||
    ip.startsWith('192.168.')
  ) {
    return { city: null, country: null };
  }

  const cached = ipGeoCache.get(ip);
  if (cached) return cached;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,city,country`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as { success?: boolean; city?: string; country?: string };
      if (json?.success) {
        const result = {
          city: json.city || null,
          country: json.country || null,
        };
        if (ipGeoCache.size > 5000) ipGeoCache.clear();
        ipGeoCache.set(ip, result);
        return result;
      }
    }
  } catch {
    // Ignore geo lookup timeouts
  }

  return { city: null, country: null };
}

export function aggregateTopLocations(
  logs: Array<{ city?: string | null; country?: string | null }>,
  limit = 5
): Array<{ city: string; country: string; count: number }> {
  const map = new Map<string, { city: string; country: string; count: number }>();
  for (const log of logs) {
    const city = (log.city || '').trim() || 'Inconnue';
    const country = (log.country || '').trim() || 'Inconnu';
    if (city === 'Inconnue' && country === 'Inconnu') continue;
    const key = `${city.toLowerCase()}|${country.toLowerCase()}`;
    const existing = map.get(key) || { city, country, count: 0 };
    existing.count += 1;
    map.set(key, existing);
  }
  return Array.from(map.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}
