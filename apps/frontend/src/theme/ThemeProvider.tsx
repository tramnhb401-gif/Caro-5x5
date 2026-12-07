import React, { createContext, useContext, useState } from 'react';
import { themeTokens, type ThemeMode } from './tokens';

interface ThemeContextValue {
  mode: ThemeMode;
  tokens: (typeof themeTokens)[ThemeMode];
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  mode: 'light',
  tokens: themeTokens.light,
  toggleTheme: () => undefined,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setMode] = useState<ThemeMode>('light');
  const toggleTheme = () => setMode((m) => (m === 'light' ? 'dark' : 'light'));

  return (
    <ThemeContext.Provider value={{ mode, tokens: themeTokens[mode], toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);