import { useColorScheme } from 'react-native';

export const LIGHT = {
  // Backgrounds
  bg: '#FFFFFF',
  bgSecondary: '#F8F9FA',
  surface: '#F1F3F4',
  surfaceElevated: '#E8EAED',

  // Text
  textPrimary: '#202124',
  textSecondary: '#5F6368',
  textMuted: '#9AA0A6',
  textBlue: '#1A73E8',
  textRed: '#D93025',

  // Actions
  answerGreen: '#00C853',
  endRed: '#EA4335',
  endRedDark: '#C62828',
  blue: '#1A73E8',
  blueLight: '#4285F4',

  // Call screen
  inCallBg: '#FFFFFF',
  callerName: '#202124',

  // Controls
  controlBg: '#F1F3F4',
  controlBgActive: '#E8F0FE',
  controlBgMuted: '#FCE8E6',

  // Nav
  navBg: '#FFFFFF',
  navActive: '#1A73E8',
  navInactive: '#5F6368',

  // Divider
  divider: '#E8EAED',

  // Incoming call
  incomingBg: '#1C2B4A',
  incomingText: '#FFFFFF',

  // Avatar pulse
  pulseRing: 'rgba(26,115,232,0.2)',

  // Search
  searchBg: '#F1F3F4',

  // White
  white: '#FFFFFF',
  black: '#000000',
};

export const DARK = {
  bg: '#121212',
  bgSecondary: '#1E1E1E',
  surface: '#2A2A2A',
  surfaceElevated: '#333333',
  textPrimary: '#FFFFFF',
  textSecondary: '#9AA0A6',
  textMuted: '#5F6368',
  textBlue: '#8AB4F8',
  textRed: '#F28B82',
  answerGreen: '#00C853',
  endRed: '#EA4335',
  endRedDark: '#C62828',
  blue: '#8AB4F8',
  blueLight: '#8AB4F8',
  inCallBg: '#1A1F36',
  callerName: '#FFFFFF',
  controlBg: 'rgba(255,255,255,0.1)',
  controlBgActive: 'rgba(138,180,248,0.2)',
  controlBgMuted: 'rgba(242,139,130,0.2)',
  navBg: '#1E1E1E',
  navActive: '#8AB4F8',
  navInactive: '#9AA0A6',
  divider: 'rgba(255,255,255,0.08)',
  incomingBg: '#1C2B4A',
  incomingText: '#FFFFFF',
  pulseRing: 'rgba(138,180,248,0.2)',
  searchBg: '#2A2A2A',
  white: '#FFFFFF',
  black: '#000000',
};

export type Theme = typeof LIGHT;

export function useTheme(): Theme {
  const scheme = useColorScheme();
  return scheme === 'dark' ? DARK : LIGHT;
}

export const AVATAR_COLORS = [
  '#4285F4', '#EA4335', '#FBBC04', '#34A853',
  '#FF6D00', '#9C27B0', '#00BCD4', '#E91E63',
];

export function getAvatarColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}