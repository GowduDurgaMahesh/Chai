import { Dimensions, PixelRatio } from 'react-native';

const { width: SW, height: SH } = Dimensions.get('window');

// ─── Base design dimensions (Pixel 6 / standard Android) ──────────────────────
const BASE_W = 390;
const BASE_H = 844;

// ─── Device size helpers ───────────────────────────────────────────────────────
export const SCREEN_W  = SW;
export const SCREEN_H  = SH;
export const IS_SMALL  = SW < 360;   // e.g. Galaxy A01, older budget phones
export const IS_LARGE  = SW >= 430;  // e.g. Pixel 8 Pro, Galaxy S Ultra
export const IS_TALL   = SH > 800;   // most modern phones
export const IS_SHORT  = SH < 700;   // compact phones

// ─── Scale helpers ─────────────────────────────────────────────────────────────
/**
 * Scale a value relative to the design width (390px).
 * Use for widths, padding, margin, avatar sizes.
 */
export const rw = (n: number): number =>
  Math.round(n * (SW / BASE_W));

/**
 * Scale a value relative to the design height (844px).
 * Use for vertical spacing where proportional height matters.
 */
export const rh = (n: number): number =>
  Math.round(n * (SH / BASE_H));

/**
 * Scale relative to the smaller of width/height ratio.
 * Good for border radii, icon sizes, uniform spacing.
 */
export const rs = (n: number): number =>
  Math.round(Math.min(rw(n), rh(n)));

/**
 * Scale font sizes with clamping to stay readable on all devices.
 * Prevents fonts from being too small on budget phones or too large on tablets.
 */
export const rf = (n: number): number => {
  const scaled = n * (SW / BASE_W);
  // Clamp: never smaller than 85% of base, never larger than 115%
  const min = n * 0.85;
  const max = n * 1.15;
  return Math.round(Math.min(Math.max(scaled, min), max));
};

// ─── Spacing system ────────────────────────────────────────────────────────────
export const SPACING = {
  xs:    rs(4),
  sm:    rs(8),
  md:    rs(12),
  lg:    rs(16),
  xl:    rs(20),
  xxl:   rs(24),
  xxxl:  rs(32),
} as const;

// ─── Font sizes ────────────────────────────────────────────────────────────────
export const FONT = {
  xs:      rf(11),
  sm:      rf(12),
  md:      rf(14),
  base:    rf(14),
  lg:      rf(16),
  xl:      rf(18),
  xxl:     rf(20),
  xxxl:    rf(24),
  display: rf(28),
} as const;

// ─── Border radius ─────────────────────────────────────────────────────────────
export const RADIUS = {
  xs:   rs(4),
  sm:   rs(6),
  md:   rs(10),
  lg:   rs(14),
  xl:   rs(20),
  xxl:  rs(28),
  pill: rs(999),
} as const;

// ─── Touch targets ─────────────────────────────────────────────────────────────
export const TOUCH = {
  sm:   rs(36),
  md:   rs(44),
  lg:   rs(52),
  xl:   rs(60),
} as const;

// ─── Hit slop ──────────────────────────────────────────────────────────────────
export const HIT_SLOP = {
  top: rs(10), bottom: rs(10), left: rs(10), right: rs(10),
} as const;