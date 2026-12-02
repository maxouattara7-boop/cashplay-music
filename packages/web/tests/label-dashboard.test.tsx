import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import LabelDashboardPage from '../src/app/dashboard/label/page';
import { AuthProvider } from '../src/context/AuthContext';

describe('Tableau de Bord Label CashPlay Music', () => {
  it('doit afficher l invitation de connexion Label lorsqu aucun utilisateur label n est connecté', () => {
    render(
      <AuthProvider>
        <LabelDashboardPage />
      </AuthProvider>
    );

    expect(screen.getByText(/Espace Label & Catalogue/i)).toBeDefined();
    expect(screen.getByText(/15 000 F CFA\/an/i)).toBeDefined();
    expect(screen.getByText(/Connexion Label/i)).toBeDefined();
  });
});
