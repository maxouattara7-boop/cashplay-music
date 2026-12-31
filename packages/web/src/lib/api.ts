export const DEFAULT_ANDROID_APK_URL =
  'https://github.com/maxouattara7-boop/cashplay-music/releases/latest/download/cashplay-music.apk';

/**
 * Retourne l'URL directe de téléchargement de l'APK Android.
 */
export function getAndroidApkDownloadUrl(): string {
  const configured = (process.env.NEXT_PUBLIC_ANDROID_APK_URL || '').trim();
  return configured || DEFAULT_ANDROID_APK_URL;
}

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

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const storage = window.localStorage;
    if (storage && typeof storage.getItem === 'function') {
      return storage.getItem('cashplay_token');
    }
  } catch {
    // Ignore storage errors in restricted/test environments
  }
  return null;
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit & { token?: string | null } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const authToken = token !== undefined ? token : getStoredToken();

  const mergedHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (authToken) {
    mergedHeaders.Authorization = `Bearer ${authToken}`;
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...rest,
    headers: mergedHeaders,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && authToken && typeof window !== 'undefined') {
      try {
        window.localStorage?.removeItem('cashplay_token');
        window.localStorage?.removeItem('cashplay_user');
        if (window.location.pathname.startsWith('/admin')) {
          window.location.replace('/console-portal');
        }
      } catch {
        // Ignore storage errors
      }
    }
    throw new Error(data.error || `Erreur API (${response.status})`);
  }

  return data as T;
}

export async function uploadAudioFile(
  token: string,
  file: File
): Promise<{ url: string; previewUrl?: string }> {
  const dataUri = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Lecture du fichier audio impossible'));
    };
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier audio'));
    reader.readAsDataURL(file);
  });

  return apiFetch<{ url: string; previewUrl?: string }>('/api/v1/uploads', {
    method: 'POST',
    token,
    body: JSON.stringify({
      dataUri,
      resourceType: 'video',
      folder: 'cashplay/audio',
    }),
  });
}
