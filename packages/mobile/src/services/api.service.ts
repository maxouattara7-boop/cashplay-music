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

export function getGoogleOAuthConfig(): {
  webClientId?: string;
  androidClientId?: string;
  iosClientId?: string;
} {
  const env = typeof process !== 'undefined' && process.env ? process.env : ({} as any);
  let extra: any = {};
  try {
    if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const appConfig = require('../../app.json');
      extra = appConfig?.expo?.extra || {};
    }
  } catch {
    // Ignore outside RN
  }

  return {
    webClientId: (env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || extra.googleWebClientId || '').trim() || undefined,
    androidClientId: (env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || extra.googleAndroidClientId || '').trim() || undefined,
    iosClientId: (env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || extra.googleIosClientId || '').trim() || undefined,
  };
}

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
    identifier?: string;
    phone?: string;
    email?: string;
    password: string;
    role: 'auditor' | 'artist' | 'label';
    stageName?: string;
    labelName?: string;
    referralCode?: string;
  }): Promise<MobileUserSession> {
    const isEmail = payload.identifier?.includes('@');
    const resolvedEmail = payload.email || (isEmail ? payload.identifier : undefined);
    const resolvedPhone = payload.phone || (!isEmail ? payload.identifier : undefined);
    const backendRole =
      payload.role === 'artist' ? 'ARTIST' : payload.role === 'label' ? 'LABEL' : 'AUDITOR';
    const data = await mobileFetch<{ user: any; token: string }>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        fullName: payload.fullName,
        email: resolvedEmail,
        phone: resolvedPhone,
        password: payload.password,
        role: backendRole,
        stageName: payload.role === 'artist' ? payload.stageName || payload.fullName : undefined,
        labelName: payload.role === 'label' ? payload.labelName || payload.fullName : undefined,
        referralCode: payload.referralCode || undefined,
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

  async loginWithGoogle(payload: {
    idToken?: string;
    accessToken?: string;
    confirmRole?: boolean;
    role?: 'auditor' | 'artist' | 'label';
    phone?: string;
    stageName?: string;
    labelName?: string;
    referralCode?: string;
  }): Promise<
    | { needsProfileCompletion: true; email: string; fullName: string }
    | { needsProfileCompletion?: false; session: MobileUserSession }
  > {
    const backendRole =
      payload.role === 'artist' ? 'ARTIST' : payload.role === 'label' ? 'LABEL' : 'AUDITOR';
    const data = await mobileFetch<any>('/api/v1/auth/google', {
      method: 'POST',
      body: JSON.stringify({
        idToken: payload.idToken,
        accessToken: payload.accessToken,
        confirmRole: payload.confirmRole,
        role: payload.confirmRole === false ? undefined : backendRole,
        phone: payload.phone || undefined,
        stageName: payload.role === 'artist' ? payload.stageName : undefined,
        labelName: payload.role === 'label' ? payload.labelName : undefined,
        referralCode: payload.referralCode || undefined,
      }),
    });
    if (data?.needsProfileCompletion) {
      return {
        needsProfileCompletion: true,
        email: data.email || '',
        fullName: data.fullName || '',
      };
    }
    const session: MobileUserSession = {
      id: data.user.id,
      name: data.user.fullName,
      identifier: data.user.email || data.user.phone || 'Google',
      role: mapBackendRoleToMobile(data.user.role),
      backendRole: data.user.role,
      referralCode: data.user.referralCode || 'CASHPLAY',
      token: data.token,
    };
    await saveMobileSession(session);
    return { session };
  },

  async getTracks(search?: string, token?: string) {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return mobileFetch<{ tracks: any[] }>(`/api/v1/tracks${qs}`, token ? { token } : undefined);
  },

  async toggleTrackLike(trackId: string, token: string) {
    return mobileFetch<{ id: string; likeCount: number; likedByMe: boolean }>(
      `/api/v1/tracks/${trackId}/like`,
      { method: 'POST', token }
    );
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

  async getLabelDashboard(token: string) {
    return mobileFetch<any>('/api/v1/labels/me', { token });
  },

  async addLabelRosterArtist(
    token: string,
    payload: { stageName: string; email?: string; identifier?: string; password?: string; artistSplitPct: number }
  ) {
    return mobileFetch<{ relation: any }>('/api/v1/labels/roster', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  async changePassword(token: string, currentPassword: string, newPassword: string) {
    return mobileFetch<{ ok: boolean; message: string }>('/api/v1/auth/change-password', {
      method: 'POST',
      token,
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async updateLabelRosterSplit(token: string, relationId: string, artistSplitPct: number) {
    return mobileFetch<{ relation: any }>(`/api/v1/labels/roster/${relationId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ artistSplitPct }),
    });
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

  async recordTrackView(trackId: string) {
    return mobileFetch(`/api/v1/tracks/${trackId}/view`, { method: 'POST' }).catch(() => null);
  },

  async getCommunityPosts(token?: string) {
    return mobileFetch<{ posts: any[]; eligibility?: { eligible: boolean; reason?: string } }>(
      '/api/v1/community/posts',
      { token }
    );
  },

  async createCommunityPost(
    token: string,
    content: string,
    imageUrl?: string,
    parentId?: string
  ) {
    return mobileFetch<{ post: any }>('/api/v1/community/posts', {
      method: 'POST',
      token,
      body: JSON.stringify({ content, imageUrl, parentId }),
    });
  },

  async toggleCommunityLike(token: string, postId: string) {
    return mobileFetch<{ postId: string; liked: boolean; likesCount: number }>(
      `/api/v1/community/posts/${postId}/like`,
      {
        method: 'POST',
        token,
      }
    );
  },

  async deleteCommunityPost(token: string, postId: string) {
    return mobileFetch<{ deleted: boolean }>(`/api/v1/community/posts/${postId}`, {
      method: 'DELETE',
      token,
    });
  },

  async deleteTrackComment(token: string, commentId: string) {
    return mobileFetch<{ deleted: boolean }>(`/api/v1/tracks/comments/${commentId}`, {
      method: 'DELETE',
      token,
    });
  },

  async getRecommendations(token: string) {
    return mobileFetch<{ tracks: any[] }>('/api/v1/tracks/recommendations', { token });
  },

  async recordStream(trackId: string, token: string) {
    return mobileFetch(`/api/v1/tracks/${trackId}/stream`, { method: 'POST', token });
  },

  async getActiveAd() {
    return mobileFetch<{ ad: { imageUrl: string; targetUrl?: string | null } | null }>(
      '/api/v1/ads/active'
    );
  },

  async recordVisit() {
    return mobileFetch('/api/v1/stats/visit', { method: 'POST' });
  },

  async sendHeartbeat(token: string, platform: 'mobile' | 'web' = 'mobile') {
    return mobileFetch('/api/v1/stats/heartbeat', {
      method: 'POST',
      token,
      body: JSON.stringify({ platform }),
    });
  },

  async supportArtist(
    token: string,
    artistId: string,
    amountXOF: number,
    paymentMethod?: string,
    message?: string
  ) {
    return mobileFetch(`/api/v1/artists/${artistId}/support`, {
      method: 'POST',
      token,
      body: JSON.stringify({ amountXOF, paymentMethod, message }),
    });
  },

  async uploadAudioDataUri(token: string, dataUri: string) {
    return mobileFetch<{ url: string; previewUrl?: string }>('/api/v1/uploads', {
      method: 'POST',
      token,
      body: JSON.stringify({
        dataUri,
        resourceType: 'video',
        folder: 'cashplay/audio',
      }),
    });
  },

  async getTrackComments(trackId: string, token?: string) {
    return mobileFetch<{ comments: any[] }>(`/api/v1/tracks/${trackId}/comments`, { token });
  },

  async postTrackComment(token: string, trackId: string, content: string, parentId?: string) {
    return mobileFetch<{ comment: any }>(`/api/v1/tracks/${trackId}/comments`, {
      method: 'POST',
      token,
      body: JSON.stringify({ content, parentId }),
    });
  },

  async toggleTrackCommentLike(token: string, commentId: string) {
    return mobileFetch<{ commentId: string; liked: boolean; likesCount: number }>(
      `/api/v1/tracks/comments/${commentId}/like`,
      {
        method: 'POST',
        token,
      }
    );
  },

  async searchArtists(q: string) {
    return mobileFetch<{ artists: any[] }>(`/api/v1/artists/search?q=${encodeURIComponent(q)}`);
  },

  async getPublicArtistProfile(artistId: string) {
    return mobileFetch<{ artist: any }>(`/api/v1/artists/${artistId}/public`);
  },

  async updateMyArtistProfile(
    token: string,
    payload: {
      bio?: string;
      photoProUrl?: string;
      cardPhotoUrl?: string;
      facebookUrl?: string;
      snapchatUrl?: string;
      youtubeUrl?: string;
    }
  ) {
    return mobileFetch<{ artist: any }>('/api/v1/artists/me/profile', {
      method: 'PATCH',
      token,
      body: JSON.stringify(payload),
    });
  },

  async getMyMelomaneProfile(token: string) {
    return mobileFetch<{ profile: any }>('/api/v1/community/profile/me', { token });
  },

  async updateMyAvatar(token: string, avatarUrl: string) {
    return mobileFetch<{ profile: any }>('/api/v1/community/profile/me', {
      method: 'PATCH',
      token,
      body: JSON.stringify({ avatarUrl }),
    });
  },

  async createRelease(
    token: string,
    payload: {
      title: string;
      type: 'SINGLE' | 'EP' | 'ALBUM';
      genre: string;
      coverUrl: string;
      description?: string;
      artistId?: string;
      isGlobalDistribution?: boolean;
      isAlloMusicDistribution?: boolean;
      tracksCount?: number;
      priceXOF?: number;
      isPreOrder?: boolean;
      officialReleaseDate?: string;
    }
  ) {
    return mobileFetch<{ release: any }>('/api/v1/releases', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  async createTrack(
    token: string,
    payload: {
      releaseId: string;
      artistId?: string;
      title: string;
      durationSeconds: number;
      trackNumber?: number;
      priceXOF: number;
      isExplicit?: boolean;
      featuringNames?: string;
      audioMasterUrl: string;
      audioPreviewUrl: string;
    }
  ) {
    return mobileFetch<{ track: any }>('/api/v1/tracks', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  async executeSasPayCheckout(token: string, body: Record<string, any>) {
    const init = await mobileFetch<{
      orderId: string;
      amountXOF: number;
      paymentUrl: string;
      mode?: 'live' | 'sandbox';
    }>('/api/v1/payments/initiate', {
      method: 'POST',
      token,
      body: JSON.stringify(body),
    });

    if (init.mode === 'sandbox') {
      await mobileFetch('/api/v1/payments/webhook', {
        method: 'POST',
        body: JSON.stringify({
          orderId: init.orderId,
          status: 'SUCCESS',
          signature: 'valid_mobile_sandbox_signature',
        }),
      });
      return init;
    }

    if (init.paymentUrl) {
      try {
        // eslint-disable-next-line @typescript-eslint/no-var-requires
        const { Linking } = require('react-native');
        if (Linking?.openURL) {
          await Linking.openURL(init.paymentUrl);
        }
      } catch {
        // Fallback silencieux si Linking indisponible
      }
    }

    for (let attempt = 0; attempt < 60; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 3000));
      const check = await mobileFetch<{ orderId: string; status: string }>(
        `/api/v1/payments/orders/${init.orderId}/status`,
        { token }
      );
      if (check.status === 'COMPLETED') {
        return init;
      }
      if (check.status === 'FAILED') {
        throw new Error('Le paiement SasPay a échoué ou a été annulé.');
      }
    }

    throw new Error(
      'Paiement en attente de confirmation SasPay. Vérifiez votre espace une fois la transaction validée.'
    );
  },

  async activateLabelSubscription(token: string, paymentMethod: string, customerPhone?: string) {
    return this.executeSasPayCheckout(token, {
      isLabelSubscription: true,
      paymentMethod: mapMobileOperatorToSasPay(paymentMethod),
      customerPhone,
    });
  },

  async payReleaseDistribution(
    token: string,
    releaseId: string,
    paymentMethod: string,
    customerPhone?: string
  ) {
    return this.executeSasPayCheckout(token, {
      releaseId,
      paymentMethod: mapMobileOperatorToSasPay(paymentMethod),
      customerPhone,
    });
  },

  async getAlloMusicStatus() {
    return mobileFetch<{ isServiceSuspended: boolean; isAccountSuspended: boolean }>(
      '/api/v1/allomusic/status'
    ).catch(() => ({ isServiceSuspended: false, isAccountSuspended: false }));
  },

  async getGenres() {
    return mobileFetch<{ genres: Array<{ id: string; name: string; tracksCount: number }> }>(
      '/api/v1/platform/genres'
    ).catch(() => ({ genres: [] }));
  },

  async getPartnerLogos() {
    return mobileFetch<{ partners: Array<{ id: string; name: string; logoUrl: string; websiteUrl?: string | null }> }>(
      '/api/v1/platform/partners'
    ).catch(() => ({ partners: [] }));
  },

  async getNextAudioAd(genre?: string) {
    const qs = genre ? `?genre=${encodeURIComponent(genre)}` : '';
    return mobileFetch<{ audioAd: { audioAdId?: string | null; title: string; artistName: string; audioUrl: string } | null }>(
      `/api/v1/ads/audio/next${qs}`
    ).catch(() => ({ audioAd: null }));
  },

  async initiateAndConfirmTrackPurchase(
    token: string,
    payload: {
      trackId: string;
      paymentMethod: string;
      customerPhone?: string;
      customAmountXOF?: number;
    }
  ) {
    return this.executeSasPayCheckout(token, {
      trackId: payload.trackId,
      paymentMethod: mapMobileOperatorToSasPay(payload.paymentMethod),
      customerPhone: payload.customerPhone,
      customAmountXOF: payload.customAmountXOF,
    });
  },

  async getNotifications(token: string) {
    return mobileFetch<{ notifications: any[]; unreadCount: number }>('/api/v1/notifications', {
      token,
    });
  },

  async markNotificationRead(token: string, id: string) {
    return mobileFetch('/api/v1/notifications/' + id + '/read', {
      method: 'PATCH',
      token,
    });
  },

  async markAllNotificationsRead(token: string) {
    return mobileFetch('/api/v1/notifications/read-all', {
      method: 'PATCH',
      token,
    });
  },

  async getMyAdCampaigns(token: string) {
    return mobileFetch<{ campaigns: any[] }>('/api/v1/ads/my-campaigns', { token });
  },

  async createAdCampaign(
    token: string,
    payload: { imageUrl: string; targetUrl?: string; daysCount: number; startDate: string }
  ) {
    return mobileFetch<{ campaign: any }>('/api/v1/ads/campaigns', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  async relaunchAdCampaign(
    token: string,
    adId: string,
    payload: { daysCount: number; startDate: string }
  ) {
    return mobileFetch<{ campaign: any }>(`/api/v1/ads/campaigns/${adId}/relaunch`, {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  async payAdCampaign(token: string, adBannerId: string) {
    return this.executeSasPayCheckout(token, {
      adBannerId,
      paymentMethod: 'SASPAY_CHECKOUT',
    });
  },

  async settleDeferredRelease(token: string, releaseId: string) {
    return mobileFetch(`/api/v1/admin/releases/${releaseId}/settle`, {
      method: 'POST',
      token,
    });
  },

  async getAdminAdCampaigns(token: string) {
    return mobileFetch<{ campaigns: any[] }>('/api/v1/admin/ads/campaigns', { token });
  },

  async reviewAdCampaign(token: string, adId: string, approve: boolean) {
    return mobileFetch(`/api/v1/admin/ads/campaigns/${adId}`, {
      method: 'PATCH',
      token,
      body: JSON.stringify({ approve }),
    });
  },

  async broadcastAdminNotification(
    token: string,
    payload: { title: string; message: string; targetRole?: string }
  ) {
    return mobileFetch<{ sentCount: number }>('/api/v1/admin/notifications/broadcast', {
      method: 'POST',
      token,
      body: JSON.stringify(payload),
    });
  },

  async getPublicPlaylists(token?: string) {
    return mobileFetch<{ playlists: any[] }>('/api/v1/playlists', { token });
  },

  async buyPlaylist(token: string, playlistId: string) {
    return this.executeSasPayCheckout(token, {
      playlistId,
      paymentMethod: 'SASPAY_CHECKOUT',
    });
  },

  async submitSuggestion(token: string, message: string) {
    return mobileFetch<{ suggestion: any }>('/api/v1/suggestions', {
      method: 'POST',
      token,
      body: JSON.stringify({ message }),
    });
  },

  async getCurrencyConfig() {
    return mobileFetch<{
      code: string;
      symbol: string;
      ratePerEuro: number;
      baseRateXofPerEuro: number;
    }>('/api/v1/currency');
  },
};

export function formatMobileAmount(
  amountXOF: number,
  cfg?: { code: string; symbol: string; ratePerEuro: number; baseRateXofPerEuro?: number } | null
): string {
  if (!cfg || cfg.code === 'XOF') {
    return `${Math.round(amountXOF).toLocaleString('fr-FR')} F CFA`;
  }
  const base = cfg.baseRateXofPerEuro || 655.957;
  const converted = amountXOF * (cfg.ratePerEuro / base);
  const rounded = converted >= 100 ? Math.round(converted) : Math.round(converted * 100) / 100;
  return `${rounded.toLocaleString('fr-FR')} ${cfg.symbol}`;
}
