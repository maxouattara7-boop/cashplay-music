import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { Navbar } from '../src/components/navigation/Navbar';
import { AuthProvider } from '../src/context/AuthContext';

describe('Navbar — Bouton Initiale et navigation par rôle', () => {
  it('affiche uniquement l initiale, masque le nom complet et regroupe Mes Sons + Déconnexion pour un Mélomane (sans Mon espace)', () => {
    render(
      <AuthProvider>
        <Navbar
          user={{
            id: 'u-aud',
            fullName: 'Maxime Ouattara',
            email: 'auditeur@cashplay.africa',
            role: 'AUDITOR',
            referralCode: 'MAX-1',
            token: 'tok',
          }}
        />
      </AuthProvider>
    );

    expect(screen.queryByText(/Maxime Ouattara/i)).toBeNull();
    expect(screen.queryByRole('link', { name: 'Mon espace' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Mes Sons' })).toBeNull();

    const initialBtn = screen.getByRole('button', { name: 'Menu utilisateur' });
    expect(initialBtn.textContent?.trim()).toBe('M');

    fireEvent.click(initialBtn);
    expect(screen.getByRole('link', { name: 'Mes Sons' }).getAttribute('href')).toBe('/my-library');
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDefined();
  });

  it('affiche le bouton Mon espace vers /dashboard/artist et le bouton initiale pour un Artiste', () => {
    render(
      <AuthProvider>
        <Navbar
          user={{
            id: 'u-art',
            fullName: 'Floby',
            email: 'floby@cashplay.africa',
            role: 'ARTIST',
            referralCode: 'FLOBY',
            token: 'tok',
          }}
        />
      </AuthProvider>
    );

    expect(screen.queryByText(/Floby/i)).toBeNull();
    const mySpaceLink = screen.getByRole('link', { name: 'Mon espace' });
    expect(mySpaceLink.getAttribute('href')).toBe('/dashboard/artist');

    const initialBtn = screen.getByRole('button', { name: 'Menu utilisateur' });
    expect(initialBtn.textContent?.trim()).toBe('F');
    fireEvent.click(initialBtn);
    expect(screen.getByRole('link', { name: 'Mes Sons' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Se déconnecter' })).toBeDefined();
  });

  it('affiche le bouton Mon espace vers /dashboard/label et le bouton initiale pour un Label', () => {
    render(
      <AuthProvider>
        <Navbar
          user={{
            id: 'u-lbl',
            fullName: 'Destiny Prod',
            email: 'label@cashplay.africa',
            role: 'LABEL',
            referralCode: 'DESTINY',
            token: 'tok',
          }}
        />
      </AuthProvider>
    );

    expect(screen.queryByText(/Destiny Prod/i)).toBeNull();
    const mySpaceLink = screen.getByRole('link', { name: 'Mon espace' });
    expect(mySpaceLink.getAttribute('href')).toBe('/dashboard/label');

    const initialBtn = screen.getByRole('button', { name: 'Menu utilisateur' });
    expect(initialBtn.textContent?.trim()).toBe('D');
  });
});
