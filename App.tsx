import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider } from './src/context/ThemeContext';
import { LocalizationProvider } from './src/localization/LocalizationContext';
import AppNavigator from './src/navigation/AppNavigator';

// ─── Error Boundary ───────────────────────────────────────────────────────────
type EBProps = { children: React.ReactNode };
type EBState = { hasError: boolean; error: string };

class ErrorBoundary extends React.Component<EBProps, EBState> {
  state: EBState = { hasError: false, error: '' };

  static getDerivedStateFromError(error: Error): EBState {
    return {
      hasError: true,
      error: error?.message ?? 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[Chai ErrorBoundary] ' + error.message);
    console.error('[Chai Stack] ' + info.componentStack);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={EB.container}>
          <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
          <View style={EB.iconBox}>
            <Text style={EB.icon}>⚠️</Text>
          </View>
          <Text style={EB.title}>Something went wrong</Text>
          <Text style={EB.message} numberOfLines={4}>
            {this.state.error}
          </Text>
          <TouchableOpacity
            style={EB.btn}
            onPress={this.handleReset}
            activeOpacity={0.85}
          >
            <Text style={EB.btnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

const EB = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 16,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  icon: { fontSize: 32 },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  message: {
    fontSize: 13,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  btn: {
    marginTop: 8,
    backgroundColor: '#16A34A',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 28,
    elevation: 4,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  btnText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
});

// ─── App root ─────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <LocalizationProvider>
            <AppNavigator />
          </LocalizationProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}