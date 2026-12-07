import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('react-native', () => ({
  Linking: { openURL: vi.fn() },
  Platform: { OS: 'android' },
}));

vi.mock('expo-file-system', () => ({
  cacheDirectory: 'file:///cache/',
  documentDirectory: 'file:///docs/',
  deleteAsync: vi.fn(),
  createDownloadResumable: vi.fn(),
  getContentUriAsync: vi.fn(),
}));

vi.mock('expo-intent-launcher', () => ({
  startActivityAsync: vi.fn(),
}));

import {
  getLocalBuildInfo,
  isUpdateAvailable,
  checkForAppUpdate,
} from '../src/services/update.service';

describe('Service de mise à jour in-app (update.service)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it('retourne buildNumber=0 si aucune variable de build CI est définie', () => {
    delete process.env.EXPO_PUBLIC_BUILD_NUMBER;
    delete process.env.EXPO_PUBLIC_COMMIT_SHA;
    expect(getLocalBuildInfo()).toEqual({ buildNumber: 0, commitSha: '' });
  });

  it('ne signale pas de mise à jour en mode dev local (buildNumber <= 0)', () => {
    expect(
      isUpdateAvailable(
        { buildNumber: 0, commitSha: '' },
        { buildNumber: 15, apkUrl: 'https://example.com/app.apk' }
      )
    ).toBe(false);
  });

  it('détecte une mise à jour quand remote.buildNumber > local.buildNumber', () => {
    expect(
      isUpdateAvailable(
        { buildNumber: 10, commitSha: 'aaa' },
        { buildNumber: 11, commitSha: 'bbb', apkUrl: 'https://example.com/app.apk' }
      )
    ).toBe(true);
  });

  it('détecte une mise à jour si même buildNumber mais commitSha différent', () => {
    expect(
      isUpdateAvailable(
        { buildNumber: 10, commitSha: 'aaa' },
        { buildNumber: 10, commitSha: 'bbb', apkUrl: 'https://example.com/app.apk' }
      )
    ).toBe(true);
  });

  it('ne signale pas de mise à jour si version identique ou plus ancienne', () => {
    expect(
      isUpdateAvailable(
        { buildNumber: 10, commitSha: 'aaa' },
        { buildNumber: 10, commitSha: 'aaa', apkUrl: 'https://example.com/app.apk' }
      )
    ).toBe(false);

    expect(
      isUpdateAvailable(
        { buildNumber: 10, commitSha: 'aaa' },
        { buildNumber: 9, commitSha: 'zzz', apkUrl: 'https://example.com/app.apk' }
      )
    ).toBe(false);
  });

  it('checkForAppUpdate retourne le manifeste quand GitHub Releases publie une version plus récente', async () => {
    process.env.EXPO_PUBLIC_BUILD_NUMBER = '5';
    process.env.EXPO_PUBLIC_COMMIT_SHA = 'oldsha';

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          version: '1.0.6',
          buildNumber: 6,
          commitSha: 'newsha',
          releaseNotes: 'Corrections et nouveautés',
          apkUrl: 'https://github.com/maxouattara7-boop/cashplay-music/releases/latest/download/cashplay-music.apk',
        }),
      })
    );

    const result = await checkForAppUpdate();
    expect(result).not.toBeNull();
    expect(result?.version).toBe('1.0.6');
    expect(result?.buildNumber).toBe(6);
  });
});
