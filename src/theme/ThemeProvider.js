import React, { createContext, useContext, useMemo } from 'react';
import { useStore } from '../store/useStore';
import { colors as lightColors, darkColors } from './colors';

const ThemeContext = createContext({ colors: lightColors, isDark: false });

export const ThemeProvider = ({ children }) => {
  const darkMode = useStore((s) => s.darkMode);
  const colors = darkMode ? darkColors : lightColors;
  const value = useMemo(() => ({ colors, isDark: Boolean(darkMode) }), [colors, darkMode]);
  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
