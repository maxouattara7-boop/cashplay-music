export interface MobileUserSession {
  id: string;
  name: string;
  identifier: string;
  role: 'auditor' | 'artist' | 'label' | 'admin';
  backendRole: 'AUDITOR' | 'ARTIST' | 'LABEL' | 'ADMIN';
  referralCode: string;
  token: string;
}

const DEFAULT_ONLINE_API_URL = 'https://cashplay-api.onrender.com';
const SESSION_STORAGE_KEY = 'cashplay_mobile_session';

export function getMobileApiBaseUrl(): string {
  const envUrl =
    typeof process !== 'undefined' && process.env
      ? process.env.EXPO_PUBLIC_API_URL
      : undefined;

  let extraUrl: string | undefined;
  try {
    if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const appConfig = require('../../app.json');
      extraUrl = appConfig?.expo?.extra?.apiUrl;
    }
  } catch {
    // Ignore outside RN
  }

  const raw = (envUrl || extraUrl || DEFAULT_ONLINE_API_URL).trim().replace(/\/+$/, '');
  if (raw.startsWith('http://') || raw.startsWith('https://')) {
    return raw;
  }
  const isLocal = raw.startsWith('localhost') || raw.startsWith('127.0.0.1');
  return `${isLocal ? 'http' : 'https'}://${raw}`;
}

let inMemorySession: string | null = null;

function getAsyncStorage(): {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
} | null {
  try {
    if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const mod = require('@react-native-async-storage/async-storage');
      return mod?.default || mod;
    }
  } catch {
    // Fallback in-memory
  }
  return null;
}

export async function saveMobileSession(session: MobileUserSession | null): Promise<void> {
  const storage = getAsyncStorage();
  if (!session) {
    inMemorySession = null;
    if (storage) await storage.removeItem(SESSION_STORAGE_KEY);
    return;
  }
  const serialized = JSON.stringify(session);
  inMemorySession = serialized;
  if (storage) await storage.setItem(SESSION_STORAGE_KEY, serialized);
}

export async function loadMobileSession(): Promise<MobileUserSession | null> {
  const storage = getAsyncStorage();
  const raw = storage ? await storage.getItem(SESSION_STORAGE_KEY) : inMemorySession;
  if (!raw) return null;
  try {
    return JSON.parse(raw) as MobileUserSession;
  } catch {
    return null;
  }
}

export function mapBackendRoleToMobile(
  backendRole?: string
): 'auditor' | 'artist' | 'label' | 'admin' {
  switch (backendRole) {
    case 'ARTIST':
      return 'artist';
    case 'LABEL':
      return 'label';
    case 'ADMIN':
      return 'admin';
    default:
      return 'auditor';
  }
}

export function mapMobileOperatorToSasPay(operatorId: string): string {
  if (operatorId.includes('ORANGE')) return 'ORANGE_MONEY';
  if (operatorId.includes('MOOV') || operatorId.includes('MTN')) return 'MOOV_MONEY';
  if (operatorId.includes('WAVE')) return 'WAVE';
  return 'CARD';
}

async function mobileFetch<T = any>(
  path: string,
  options: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = options;
  const reqHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (token) {
    reqHeaders.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${getMobileApiBaseUrl()}${path}`, {
    ...rest,
    headers: reqHeaders,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Erreur réseau (${res.status})`);
  }
  return data as T;
}

export const mobileApi = {
  async login(identifier: string, password: string): Promise<MobileUserSession> {
    const data = await mobileFetch<{ user: any; token: string }>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    const session: MobileUserSession = {
      id: data.user.id,
      name: data.user.fullName,
      identifier: data.user.email || data.user.phone || identifier,
      role: mapBackendRoleToMobile(data.user.role),
      backendRole: data.user.role,
      referralCode: data.user.referralCode || 'CASHPLAY',
      token: data.token,
    };
    await saveMobileSession(session);
    return session;
  },

  async register(payload: {
    fullName: string;
    identifier: string;
    password: string;
    role: 'auditor' | 'artist';
  }): Promise<MobileUserSession> {
    const isEmail = payload.identifier.includes('@');
    const backendRole = payload.role === 'artist' ? 'ARTIST' : 'AUDITOR';
    const data = await mobileFetch<{ user: any; token: string }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: payload.fullName,
        email: isEmail ? payload.identifier : undefined,
        phone: !isEmail ? payload.identifier : undefined,
        password: payload.password,
        role: backendRole,
        stageName: payload.role === 'artist' ? payload.fullName : undefined,
      }),
    });
    const session: MobileUserSession = {
      id: data.user.id,
      name: data.user.fullName,
      identifier: data.user.email || data.user.phone || payload.identifier,
      role: mapBackendRoleToMobile(data.user.role),
      backendRole: data.user.role,
      referralCode: data.user.referralCode || 'CASHPLAY',
      token: data.token,
    };
    await saveMobileSession(session);
    return session;
  },

  async getTracks(search?: string) {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return mobileFetch<{ tracks: any[] }>(`/api/v1/tracks${qs}`);
  },

  async getPreOrders() {
    return mobileFetch<{ releases: any[] }>('/api/v1/releases?preOrder=true');
  },

  async getMyLibrary(token: string) {
    return mobileFetch<{ purchases: any[] }>('/api/v1/tracks/library/me', { token });
  },

  async getAffiliationStats(token: string) {
    return mobileFetch<{
      referralCode: string;
      qualifiedReferralsCount?: number;
      qualifiedCount?: number;
      targetThreshold?: number;
      freeDownloadsEarned?: number;
    }>('/api/v1/affiliations/stats', { token });
  },

  async getArtistDashboard(token: string) {
    return mobileFetch<any>('/api/v1/tracks/artist/me', { token });
  },

  async getMyPayouts(token: string) {
    return mobileFetch<{ payouts: any[] }>('/api/v1/payouts/my-payouts', { token });
  },

  async requestPayout(
    token: string,
    payload: { amountXOF: number; phoneNumber: string; paymentMethod: string }
  ) {
    return mobileFetch<{ payout: any }>('/api/v1/payouts/request', {
      method: 'POST',
      token,
      body: JSON.stringify({
        amountXOF: payload.amountXOF,
        phoneNumber: payload.phoneNumber,
        paymentMethod: mapMobileOperatorToSasPay(payload.paymentMethod),
      }),
    });
  },

  async initiateAndConfirmTrackPurchase(
    token: string,
    payload: { trackId: string; paymentMethod: string; customerPhone?: string }
  ) {
    const init = await mobileFetch<{ orderId: string; amountXOF: number; paymentUrl: string }>(
      '/api/v1/payments/initiate',
      {
        method: 'POST',
        token,
        body: JSON.stringify({
          trackId: payload.trackId,
          paymentMethod: mapMobileOperatorToSasPay(payload.paymentMethod),
          customerPhone: payload.customerPhone,
        }),
      }
    );

    // Validation webhook sandbox tant que SasPay prod n'est pas branché
    await mobileFetch('/api/v1/payments/webhook', {
      method: 'POST',
      body: JSON.stringify({
        orderId: init.orderId,
        status: 'SUCCESS',
        signature: 'valid_mobile_sandbox_signature',
      }),
    });

    return init;
  },
};
