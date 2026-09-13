import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/context/ThemeContext';
import { LocalizationProvider } from './src/localization/LocalizationContext';
import AppNavigator from './src/navigation/AppNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LocalizationProvider>
          <AppNavigator />
        </LocalizationProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}