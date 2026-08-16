/**
 * CHAI DESIGN SYSTEM
 * Single source of truth for all visual tokens.
 * Import from here — never hardcode values in screens.
 */

// ─── COLOR PALETTE ────────────────────────────────────────────────────────────
export const PALETTE = {
  // Brand
  green50:  '#F0FDF4',
  green100: '#DCFCE7',
  green500: '#22C55E',
  green600: '#16A34A',
  green700: '#15803D',

  // Blue
  blue50:  '#EFF6FF',
  blue100: '#DBEAFE',
  blue500: '#3B82F6',
  blue600: '#2563EB',

  // Red
  red50:  '#FEF2F2',
  red100: '#FEE2E2',
  red500: '#EF4444',
  red600: '#DC2626',

  // Purple
  purple500: '#7C3AED',
  purple600: '#6D28D9',

  // Orange
  orange500: '#F97316',

  // Neutral
  white:   '#FFFFFF',
  black:   '#000000',
  gray50:  '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // Dark mode neutrals
  dark900: '#0D0F14',
  dark800: '#111318',
  dark700: '#181B22',
  dark600: '#1F222A',
  dark500: '#282C36',
  dark400: '#353A47',
  dark300: '#4B5263',
};

// ─── SEMANTIC COLORS ──────────────────────────────────────────────────────────
export const COLORS = {
  // Primary actions
  primary:        PALETTE.green600,
  primaryLight:   PALETTE.green500,
  primaryDark:    PALETTE.green700,
  primaryBg:      PALETTE.green50,
  primaryTint:    PALETTE.green600 + '18',

  // Secondary actions
  secondary:      PALETTE.blue500,
  secondaryLight: PALETTE.blue500,
  secondaryBg:    PALETTE.blue50,
  secondaryTint:  PALETTE.blue500 + '18',

  // Destructive
  danger:         PALETTE.red500,
  dangerLight:    PALETTE.red600,
  dangerBg:       PALETTE.red50,
  dangerTint:     PALETTE.red500 + '18',

  // Call screen
  callBg:         '#0A0F1E',
  callSurface:    'rgba(255,255,255,0.09)',
  callSurfaceActive: 'rgba(255,255,255,0.22)',
  callText:       '#FFFFFF',
  callTextMuted:  'rgba(255,255,255,0.5)',
  endCall:        PALETTE.red500,
  activeCall:     '#00C853',
} as const;

// ─── LIGHT THEME SURFACE COLORS ───────────────────────────────────────────────
export const LIGHT_SURFACES = {
  bg:           PALETTE.white,
  bgSecondary:  PALETTE.gray50,
  surface:      PALETTE.gray100,
  surfaceRaised: PALETTE.white,
  border:       PALETTE.gray200,
  borderFocus:  COLORS.primary,
  borderError:  COLORS.danger,
} as const;

// ─── DARK THEME SURFACE COLORS ────────────────────────────────────────────────
export const DARK_SURFACES = {
  bg:           PALETTE.dark900,
  bgSecondary:  PALETTE.dark800,
  surface:      PALETTE.dark700,
  surfaceRaised: PALETTE.dark600,
  border:       PALETTE.dark400,
  borderFocus:  PALETTE.green500,
  borderError:  PALETTE.red500,
} as const;

// ─── TYPOGRAPHY ───────────────────────────────────────────────────────────────
export const TYPE = {
  // Font sizes — 8-step scale
  size: {
    xs:      11,
    sm:      13,
    base:    15,
    md:      16,
    lg:      18,
    xl:      20,
    '2xl':   24,
    '3xl':   28,
    '4xl':   32,
    display: 36,
  },

  // Font weights
  weight: {
    regular:   '400' as const,
    medium:    '500' as const,
    semibold:  '600' as const,
    bold:      '700' as const,
    light:     '300' as const,
  },

  // Line heights
  leading: {
    tight:   1.2,
    snug:    1.35,
    normal:  1.5,
    relaxed: 1.625,
  },

  // Letter spacing
  tracking: {
    tight:  -0.4,
    normal:  0,
    wide:    0.6,
    wider:   1.2,
  },
} as const;

// ─── SPACING — 4px base grid ──────────────────────────────────────────────────
export const SPACE = {
  0:   0,
  1:   4,
  2:   8,
  3:   12,
  4:   16,
  5:   20,
  6:   24,
  7:   28,
  8:   32,
  10:  40,
  12:  48,
  16:  64,
  20:  80,
} as const;

// ─── BORDER RADIUS ────────────────────────────────────────────────────────────
export const ROUND = {
  none:   0,
  xs:     4,
  sm:     8,
  md:     12,
  lg:     16,
  xl:     20,
  '2xl':  24,
  '3xl':  32,
  full:   9999,
} as const;

// ─── SHADOWS ──────────────────────────────────────────────────────────────────
export const SHADOW = {
  none: {
    elevation: 0,
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
  },
  sm: {
    elevation: 2,
    shadowColor: PALETTE.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  md: {
    elevation: 4,
    shadowColor: PALETTE.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
  },
  lg: {
    elevation: 6,
    shadowColor: PALETTE.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
  },
  xl: {
    elevation: 8,
    shadowColor: PALETTE.black,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 20,
  },
  colored: (color: string) => ({
    elevation: 6,
    shadowColor: color,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  }),
} as const;

// ─── COMPONENT SIZES ──────────────────────────────────────────────────────────
export const SIZE = {
  // Touch targets
  touchSm:   40,
  touchMd:   48,
  touchLg:   54,
  touchXl:   60,

  // Avatars
  avatarXs:  28,
  avatarSm:  36,
  avatarMd:  44,
  avatarLg:  56,
  avatarXl:  80,
  avatar2xl: 96,

  // Icons
  iconSm:   16,
  iconMd:   20,
  iconLg:   24,
  iconXl:   28,

  // Input
  inputHeight: 54,
  inputRadius: ROUND.md,
  inputBorderWidth: 1.5,

  // Button
  btnHeight:   54,
  btnRadius:   ROUND.full,
  btnIconSize: 20,
} as const;

// ─── ANIMATION ────────────────────────────────────────────────────────────────
export const ANIM = {
  fast:   150,
  normal: 250,
  slow:   400,
} as const;

// ─── HIT SLOP ─────────────────────────────────────────────────────────────────
export const HIT = { top: 10, bottom: 10, left: 10, right: 10 } as const;

// ─── CONVENIENCE EXPORTS ─────────────────────────────────────────────────────
export const DS = {
  COLORS,
  PALETTE,
  TYPE,
  SPACE,
  ROUND,
  SHADOW,
  SIZE,
  ANIM,
  HIT,
} as const;

export default DS;