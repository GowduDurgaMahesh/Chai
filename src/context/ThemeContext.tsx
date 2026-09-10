import React, { createContext, useState, useEffect, useCallback } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { LIGHT, DARK, Theme, ThemeMode } from '../constants/theme';

const THEME_KEY = 'chai_theme_mode';

interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
}

export const ThemeContext = createContext<ThemeContextValue>({
  theme: LIGHT,
  mode: 'light',
  setMode: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [loaded, setLoaded] = useState(false);

  // Load saved preference — default to 'light' if nothing saved
  useEffect(() => {
    AsyncStorage.getItem(THEME_KEY).then(saved => {
      if (saved === 'light' || saved === 'dark' || saved === 'system') {
        setModeState(saved);
      } else {
        // First launch — explicitly save light as default
        setModeState('light');
        AsyncStorage.setItem(THEME_KEY, 'light');
      }
      setLoaded(true);
    });
  }, []);

  const setMode = useCallback((newMode: ThemeMode) => {
    setModeState(newMode);
    AsyncStorage.setItem(THEME_KEY, newMode);
  }, []);

  // Resolve actual theme
  const resolvedTheme: Theme = (() => {
    if (mode === 'system') {
      return systemScheme === 'dark' ? DARK : LIGHT;
    }
    return mode === 'dark' ? DARK : LIGHT;
  })();

  if (!loaded) return null;

  return (
    <ThemeContext.Provider value={{ theme: resolvedTheme, mode, setMode }}>
      {children}
    </ThemeContext.Provider>
  );
}