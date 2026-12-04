import React, { createContext, useContext } from 'react';
import { useStore } from '../store/useStore';
import { colors as lightColors, darkColors } from './colors';

const ThemeContext = createContext({ colors: lightColors, isDark: false });

export const ThemeProvider = ({ children }) => {
  const darkMode = useStore((s) => s.darkMode);
  const colors = darkMode ? darkColors : lightColors;
  return (
    <ThemeContext.Provider value={{ colors, isDark: darkMode }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
