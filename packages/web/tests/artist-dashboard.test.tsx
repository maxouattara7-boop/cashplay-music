import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import ArtistDashboard from '../src/app/dashboard/artist/page';
import { AuthProvider } from '../src/context/AuthContext';

describe('Espace Personnel Artiste CashPlay Music', () => {
  it('doit rester strictement séparé de l interface Admin', () => {
    render(
      <AuthProvider>
        <ArtistDashboard />
      </AuthProvider>
    );

    expect(screen.getByText(/Espace strictement réservé aux Artistes/i)).toBeDefined();
    expect(screen.queryByText(/Back-Office Administrateur/i)).toBeNull();
    expect(screen.queryByText(/Marge CashPlay/i)).toBeNull();
  });
});
