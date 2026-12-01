import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import DownloadAppPage from '../src/app/download/page';
import { AuthProvider } from '../src/context/AuthContext';

describe('Page de Téléchargement App Mobile (/download)', () => {
  const originalApkUrl = process.env.NEXT_PUBLIC_ANDROID_APK_URL;

  afterEach(() => {
    if (originalApkUrl === undefined) {
      delete process.env.NEXT_PUBLIC_ANDROID_APK_URL;
    } else {
      process.env.NEXT_PUBLIC_ANDROID_APK_URL = originalApkUrl;
    }
  });

  it('affiche le bouton de téléchargement direct APK quand NEXT_PUBLIC_ANDROID_APK_URL est défini', () => {
    process.env.NEXT_PUBLIC_ANDROID_APK_URL = 'https://expo.dev/artifacts/eas/cashplay-music.apk';

    render(
      <AuthProvider>
        <DownloadAppPage />
      </AuthProvider>
    );

    const link = screen.getByRole('link', { name: /Télécharger pour Android \(\.APK\)/i });
    expect(link.getAttribute('href')).toBe('https://expo.dev/artifacts/eas/cashplay-music.apk');
  });

  it('affiche les instructions Android et iOS', () => {
    render(
      <AuthProvider>
        <DownloadAppPage />
      </AuthProvider>
    );

    expect(screen.getByText(/Comment installer l'APK sur Android/i)).toBeDefined();
    expect(screen.getByText(/Utilisateurs iPhone \(iOS\)/i)).toBeDefined();
  });
});
