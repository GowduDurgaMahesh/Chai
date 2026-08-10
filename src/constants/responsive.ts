import { Dimensions, PixelRatio, Platform } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const BASE_WIDTH = 360;
const BASE_HEIGHT = 800;

const widthScale = SCREEN_WIDTH / BASE_WIDTH;
const heightScale = SCREEN_HEIGHT / BASE_HEIGHT;

export function rw(size: number): number {
  return Math.round(size * widthScale);
}

export function rh(size: number): number {
  return Math.round(size * heightScale);
}

export function rf(size: number): number {
  return Math.round(PixelRatio.roundToNearestPixel(size * widthScale));
}

export function rs(size: number): number {
  return Math.round(size * Math.min(widthScale, heightScale));
}

export const SCREEN = {
  width: SCREEN_WIDTH,
  height: SCREEN_HEIGHT,
  isSmall: SCREEN_WIDTH < 360,
  isMedium: SCREEN_WIDTH >= 360 && SCREEN_WIDTH < 400,
  isLarge: SCREEN_WIDTH >= 400,
};

export const HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 };

export const SPACING = {
  xs: rs(4),
  sm: rs(8),
  md: rs(12),
  lg: rs(16),
  xl: rs(20),
  xxl: rs(24),
  xxxl: rs(32),
};

export const RADIUS = {
  sm: rs(8),
  md: rs(12),
  lg: rs(16),
  xl: rs(20),
  pill: rs(100),
};

export const FONT = {
  xs: rf(11),
  sm: rf(13),
  md: rf(15),
  lg: rf(17),
  xl: rf(20),
  xxl: rf(24),
  xxxl: rf(28),
  display: rf(34),
};

export const TOUCH = {
  sm: rh(40),
  md: rh(48),
  lg: rh(54),
  xl: rh(60),
};