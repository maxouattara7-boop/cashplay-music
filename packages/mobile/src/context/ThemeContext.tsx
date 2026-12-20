import React, { createContext, useContext } from 'react';

export type MobileThemeMode = 'dark';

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
  return (
    <ThemeContext.Provider
      value={{
        theme: 'dark',
        toggleTheme: () => {},
        bgColor: '#0c0d0e',
        surfaceColor: '#121316',
        textColor: '#ffffff',
        subTextColor: '#A1A1AA',
        borderColor: '#27272A',
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useMobileTheme = () => useContext(ThemeContext);
