import { describe, it, expect, afterEach } from 'vitest';
import { getApiBaseUrl } from '../src/lib/api';

describe('Utilitaire getApiBaseUrl', () => {
  const originalEnv = process.env.NEXT_PUBLIC_API_URL;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.NEXT_PUBLIC_API_URL;
    } else {
      process.env.NEXT_PUBLIC_API_URL = originalEnv;
    }
  });

  it('retourne http://localhost:4000 par défaut', () => {
    delete process.env.NEXT_PUBLIC_API_URL;
    expect(getApiBaseUrl()).toBe('http://localhost:4000');
  });

  it('préfixe automatiquement https:// pour un hôte Render nu', () => {
    process.env.NEXT_PUBLIC_API_URL = 'cashplay-api.onrender.com/';
    expect(getApiBaseUrl()).toBe('https://cashplay-api.onrender.com');
  });

  it('conserve le protocole s il est déjà présent', () => {
    process.env.NEXT_PUBLIC_API_URL = 'https://api.cashplay.africa/';
    expect(getApiBaseUrl()).toBe('https://api.cashplay.africa');
  });
});
