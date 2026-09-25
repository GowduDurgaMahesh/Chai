import { useContext } from 'react';
import { useColorScheme } from 'react-native';
import { ThemeContext } from '../context/ThemeContext';

export type ThemeMode = 'light' | 'dark' | 'system';

// ─── Light theme ──────────────────────────────────────────────────────────────
export const LIGHT = {
  bg:               '#FFFFFF',
  bgSecondary:      '#F8F9FA',
  surface:          '#F1F3F4',
  surfaceElevated:  '#E8EAED',

  textPrimary:      '#202124',
  textSecondary:    '#5F6368',
  textMuted:        '#9AA0A6',
  textBlue:         '#1A73E8',
  textRed:          '#D93025',

  answerGreen:      '#16A34A',
  endRed:           '#EA4335',
  endRedDark:       '#C62828',
  blue:             '#1A73E8',
  blueLight:        '#4285F4',

  controlBg:        '#F1F3F4',
  controlBgActive:  '#E8F0FE',
  controlBgMuted:   '#FCE8E6',

  navBg:            '#FFFFFF',
  navActive:        '#1A73E8',
  navInactive:      '#5F6368',

  divider:          '#E8EAED',

  incomingBg:       '#1C2B4A',
  incomingText:     '#FFFFFF',
  pulseRing:        'rgba(26,115,232,0.2)',
  searchBg:         '#F1F3F4',
  white:            '#FFFFFF',
  black:            '#000000',

  callBg:           '#FFFFFF',
  callBgSecondary:  '#F8F9FA',
  callSurface:      '#F1F3F4',
  callSurfaceActive:'#E8EAED',
  callText:         '#202124',
  callTextMuted:    '#9AA0A6',
  callTextSub:      '#5F6368',
  callStatusDot:    '#16A34A',
  callDivider:      '#E8EAED',
  callControlBorder:'#E8EAED',

  isDark: false,
} as const;

// ─── Dark theme ───────────────────────────────────────────────────────────────
export const DARK = {
  bg:               '#121212',
  bgSecondary:      '#1E1E1E',
  surface:          '#2A2A2A',
  surfaceElevated:  '#333333',

  textPrimary:      '#FFFFFF',
  textSecondary:    '#9AA0A6',
  textMuted:        '#5F6368',
  textBlue:         '#8AB4F8',
  textRed:          '#F28B82',

  answerGreen:      '#00C853',
  endRed:           '#EA4335',
  endRedDark:       '#C62828',
  blue:             '#8AB4F8',
  blueLight:        '#8AB4F8',

  controlBg:        'rgba(255,255,255,0.1)',
  controlBgActive:  'rgba(138,180,248,0.2)',
  controlBgMuted:   'rgba(242,139,130,0.2)',

  navBg:            '#1E1E1E',
  navActive:        '#8AB4F8',
  navInactive:      '#9AA0A6',

  divider:          'rgba(255,255,255,0.08)',

  incomingBg:       '#1C2B4A',
  incomingText:     '#FFFFFF',
  pulseRing:        'rgba(138,180,248,0.2)',
  searchBg:         '#2A2A2A',
  white:            '#FFFFFF',
  black:            '#000000',

  callBg:           '#0D1117',
  callBgSecondary:  '#161B22',
  callSurface:      'rgba(255,255,255,0.08)',
  callSurfaceActive:'rgba(255,255,255,0.18)',
  callText:         '#FFFFFF',
  callTextMuted:    'rgba(255,255,255,0.45)',
  callTextSub:      'rgba(255,255,255,0.65)',
  callStatusDot:    '#00C853',
  callDivider:      'rgba(255,255,255,0.08)',
  callControlBorder:'rgba(255,255,255,0.12)',

  isDark: true,
} as const;

export type Theme = typeof LIGHT;

// ─── Hooks ────────────────────────────────────────────────────────────────────
export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  const colorScheme = useColorScheme();
  // Derive the actual theme object from the stored mode
  const effective = ctx.mode === 'system'
    ? (colorScheme ?? 'light')
    : ctx.mode;
  return effective === 'dark' ? (DARK as unknown as Theme) : LIGHT;
}

export function useThemeMode(): {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
} {
  const ctx = useContext(ThemeContext);
  return { mode: ctx.mode, setMode: ctx.setMode };
}

// ─── Avatar color utility ─────────────────────────────────────────────────────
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