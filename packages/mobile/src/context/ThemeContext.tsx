import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type MobileThemeMode = 'dark' | 'light';

interface MobileThemeContextType {
  theme: MobileThemeMode;
  toggleTheme: () => void;
  bgColor: string;
  surfaceColor: string;
  textColor: string;
  subTextColor: string;
  borderColor: string;
}

const ThemeContext = createContext<MobileThemeContextType>({
  theme: 'dark',
  toggleTheme: () => {},
  bgColor: '#0c0d0e',
  surfaceColor: '#121316',
  textColor: '#ffffff',
  subTextColor: '#A1A1AA',
  borderColor: '#27272A',
});

export const MobileThemeProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [theme, setTheme] = useState<MobileThemeMode>('dark');

  useEffect(() => {
    AsyncStorage.getItem('cashplay_mobile_theme')
      .then((val) => {
        if (val === 'light' || val === 'dark') setTheme(val);
      })
      .catch(() => null);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: MobileThemeMode = prev === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem('cashplay_mobile_theme', next).catch(() => null);
      return next;
    });
  };

  const isLight = theme === 'light';
  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        bgColor: isLight ? '#F4F7F5' : '#0c0d0e',
        surfaceColor: isLight ? '#FFFFFF' : '#121316',
        textColor: isLight ? '#111827' : '#ffffff',
        subTextColor: isLight ? '#4B5563' : '#A1A1AA',
        borderColor: isLight ? '#D1D5DB' : '#27272A',
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useMobileTheme = () => useContext(ThemeContext);
