import { describe, it, expect, afterEach } from 'vitest';
import {
  getMobileApiBaseUrl,
  mapBackendRoleToMobile,
  mapMobileOperatorToSasPay,
  saveMobileSession,
  loadMobileSession,
} from '../src/services/api.service';

describe('Service API Mobile CashPlay Music', () => {
  const originalEnv = process.env.EXPO_PUBLIC_API_URL;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.EXPO_PUBLIC_API_URL;
    } else {
      process.env.EXPO_PUBLIC_API_URL = originalEnv;
    }
  });

  it('retourne l URL API en ligne par défaut et normalise EXPO_PUBLIC_API_URL', () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    expect(getMobileApiBaseUrl()).toBe('https://cashplay-api.onrender.com');

    process.env.EXPO_PUBLIC_API_URL = 'https://mon-api.onrender.com/';
    expect(getMobileApiBaseUrl()).toBe('https://mon-api.onrender.com');
  });

  it('mappe correctement les rôles et opérateurs Mobile Money vers SasPay', () => {
    expect(mapBackendRoleToMobile('ARTIST')).toBe('artist');
    expect(mapBackendRoleToMobile('AUDITOR')).toBe('auditor');
    expect(mapMobileOperatorToSasPay('ORANGE_BURKINA')).toBe('ORANGE_MONEY');
    expect(mapMobileOperatorToSasPay('MOOV_BURKINA')).toBe('MOOV_MONEY');
    expect(mapMobileOperatorToSasPay('WAVE_BF_CI')).toBe('WAVE');
    expect(mapMobileOperatorToSasPay('CARD')).toBe('CARD');
  });

  it('sauvegarde et restaure la session utilisateur mobile', async () => {
    await saveMobileSession({
      id: 'u-1',
      name: 'Maxime Ouattara',
      identifier: 'auditeur@cashplay.africa',
      role: 'auditor',
      backendRole: 'AUDITOR',
      referralCode: 'CASHPLAY-BF-77',
      token: 'jwt-test',
    });

    const loaded = await loadMobileSession();
    expect(loaded?.id).toBe('u-1');
    expect(loaded?.token).toBe('jwt-test');

    await saveMobileSession(null);
    const cleared = await loadMobileSession();
    expect(cleared).toBeNull();
  });
});
