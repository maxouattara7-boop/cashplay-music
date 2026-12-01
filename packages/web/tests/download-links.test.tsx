import { describe, it, expect, afterEach } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { Navbar } from '../src/components/navigation/Navbar';
import { HeroBanner } from '../src/components/home/HeroBanner';
import { AuthProvider } from '../src/context/AuthContext';
import { DEFAULT_ANDROID_APK_URL } from '../src/lib/api';

describe('Boutons de téléchargement direct de l app mobile', () => {
  const originalApkUrl = process.env.NEXT_PUBLIC_ANDROID_APK_URL;

  afterEach(() => {
    if (originalApkUrl === undefined) {
      delete process.env.NEXT_PUBLIC_ANDROID_APK_URL;
    } else {
      process.env.NEXT_PUBLIC_ANDROID_APK_URL = originalApkUrl;
    }
  });

  it('lance directement le téléchargement APK depuis la Navbar et HeroBanner avec l URL permanente par défaut', () => {
    delete process.env.NEXT_PUBLIC_ANDROID_APK_URL;

    render(
      <AuthProvider>
        <Navbar />
        <HeroBanner onExploreClick={() => {}} onDistributeClick={() => {}} />
      </AuthProvider>
    );

    const navLink = screen.getByRole('link', { name: "Télécharger l'App" });
    const heroLink = screen.getByRole('link', { name: /Télécharger l'App Android/i });

    expect(navLink.getAttribute('href')).toBe(DEFAULT_ANDROID_APK_URL);
    expect(navLink.getAttribute('download')).toBe('CashPlay-Music.apk');
    expect(heroLink.getAttribute('href')).toBe(DEFAULT_ANDROID_APK_URL);
    expect(heroLink.getAttribute('download')).toBe('CashPlay-Music.apk');
  });

  it('utilise NEXT_PUBLIC_ANDROID_APK_URL si définie', () => {
    process.env.NEXT_PUBLIC_ANDROID_APK_URL = 'https://cdn.cashplay.africa/cashplay.apk';

    render(
      <AuthProvider>
        <Navbar />
      </AuthProvider>
    );

    const navLink = screen.getByRole('link', { name: "Télécharger l'App" });
    expect(navLink.getAttribute('href')).toBe('https://cdn.cashplay.africa/cashplay.apk');
  });
});
