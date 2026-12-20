'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiFetch } from '../lib/api';

export interface PlatformCurrency {
  code: string;
  symbol: string;
  ratePerEuro: number;
  baseRateXofPerEuro: number;
}

const DEFAULT_CURRENCY: PlatformCurrency = {
  code: 'XOF',
  symbol: 'F CFA',
  ratePerEuro: 655.957,
  baseRateXofPerEuro: 655.957,
};

interface CurrencyContextType {
  currency: PlatformCurrency;
  convertFromXOF: (amountXOF: number) => number;
  formatAmount: (amountXOF: number) => string;
  refreshCurrency: () => Promise<void>;
}

const CurrencyContext = createContext<CurrencyContextType>({
  currency: DEFAULT_CURRENCY,
  convertFromXOF: (v) => v,
  formatAmount: (v) => `${Math.round(v).toLocaleString('fr-FR')} F CFA`,
  refreshCurrency: async () => {},
});

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrency] = useState<PlatformCurrency>(DEFAULT_CURRENCY);

  const refreshCurrency = useCallback(async () => {
    try {
      const res = await apiFetch<PlatformCurrency>('/api/v1/currency', { token: null });
      if (res?.code && res?.ratePerEuro > 0) {
        setCurrency(res);
      }
    } catch {
      // Keep default XOF
    }
  }, []);

  useEffect(() => {
    void refreshCurrency();
  }, [refreshCurrency]);

  const convertFromXOF = useCallback(
    (amountXOF: number) => {
      const base = currency.baseRateXofPerEuro || 655.957;
      if (currency.code === 'XOF' || Math.abs(currency.ratePerEuro - base) < 0.001) {
        return Math.round(amountXOF);
      }
      const raw = amountXOF * (currency.ratePerEuro / base);
      return raw >= 100 ? Math.round(raw) : Math.round(raw * 100) / 100;
    },
    [currency]
  );

  const formatAmount = useCallback(
    (amountXOF: number) => {
      const converted = convertFromXOF(amountXOF);
      return `${converted.toLocaleString('fr-FR')} ${currency.symbol}`;
    },
    [convertFromXOF, currency.symbol]
  );

  return (
    <CurrencyContext.Provider value={{ currency, convertFromXOF, formatAmount, refreshCurrency }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
