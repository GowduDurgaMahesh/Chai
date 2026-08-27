import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ViewStyle,
} from 'react-native';
import { useTheme } from '../../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, rw, rs } from '../../constants/responsive';

interface ErrorStateProps {
  title?: string;
  message?: string;
  emoji?: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: ViewStyle;
}

export default function ErrorState({
  title = 'Something went wrong',
  message = 'An unexpected error occurred. Please try again.',
  emoji = '⚠️',
  onRetry,
  retryLabel = 'Try Again',
  style,
}: ErrorStateProps) {
  const T = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconBox, { backgroundColor: T.endRed + '12' }]}>
        <Text style={styles.emoji}>{emoji}</Text>
      </View>
      <Text style={[styles.title, { color: T.textPrimary }]}>{title}</Text>
      <Text style={[styles.message, { color: T.textMuted }]}>{message}</Text>
      {onRetry && (
        <TouchableOpacity
          style={[styles.retryBtn, { backgroundColor: T.answerGreen }]}
          onPress={onRetry}
          activeOpacity={0.85}
        >
          <Text style={styles.retryText}>{retryLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Empty state ────────────────────────────────────────────────────────────────
interface EmptyStateProps {
  title: string;
  message?: string;
  emoji?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export function EmptyState({
  title, message, emoji = '📭',
  actionLabel, onAction, style,
}: EmptyStateProps) {
  const T = useTheme();

  return (
    <View style={[styles.container, style]}>
      <View style={[styles.iconBox, { backgroundColor: T.surface }]}>
        <Text style={styles.emoji}>{emoji}</Text>
      </View>
      <Text style={[styles.title, { color: T.textPrimary }]}>{title}</Text>
      {message && (
        <Text style={[styles.message, { color: T.textMuted }]}>{message}</Text>
      )}
      {onAction && actionLabel && (
        <TouchableOpacity
          style={[styles.retryBtn, { backgroundColor: T.answerGreen }]}
          onPress={onAction}
          activeOpacity={0.85}
        >
          <Text style={styles.retryText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Offline state ──────────────────────────────────────────────────────────────
export function OfflineState({ onRetry }: { onRetry?: () => void }) {
  const T = useTheme();

  return (
    <View style={[styles.container]}>
      <View style={[styles.iconBox, { backgroundColor: T.surface }]}>
        <Text style={styles.emoji}>📡</Text>
      </View>
      <Text style={[styles.title, { color: T.textPrimary }]}>No Connection</Text>
      <Text style={[styles.message, { color: T.textMuted }]}>
        Check your internet connection and try again.
      </Text>
      {onRetry && (
        <TouchableOpacity
          style={[styles.retryBtn, { backgroundColor: T.blue }]}
          onPress={onRetry}
          activeOpacity={0.85}
        >
          <Text style={styles.retryText}>Retry</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Inline error banner ─────────────────────────────────────────────────────────
interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
  style?: ViewStyle;
}

export function ErrorBanner({ message, onDismiss, style }: ErrorBannerProps) {
  const T = useTheme();
  if (!message) return null;

  return (
    <View style={[
      styles.banner,
      { backgroundColor: T.endRed + '14', borderColor: T.endRed + '35' },
      style,
    ]}>
      <Text style={styles.bannerIcon}>⚠️</Text>
      <Text style={[styles.bannerText, { color: T.endRed }]} numberOfLines={3}>
        {message}
      </Text>
      {onDismiss && (
        <TouchableOpacity onPress={onDismiss} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={[styles.dismissIcon, { color: T.endRed }]}>✕</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Success banner ────────────────────────────────────────────────────────────
export function SuccessBanner({ message, style }: { message: string; style?: ViewStyle }) {
  const T = useTheme();
  if (!message) return null;

  return (
    <View style={[
      styles.banner,
      { backgroundColor: T.answerGreen + '14', borderColor: T.answerGreen + '35' },
      style,
    ]}>
      <Text style={styles.bannerIcon}>✅</Text>
      <Text style={[styles.bannerText, { color: T.answerGreen }]} numberOfLines={2}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl * 2,
    paddingHorizontal: SPACING.xxxl,
    gap: SPACING.md,
  },
  iconBox: {
    width: rw(72),
    height: rw(72),
    borderRadius: rw(36),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  emoji: { fontSize: rw(32) },
  title: {
    fontSize: FONT.lg,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  message: {
    fontSize: FONT.sm,
    textAlign: 'center',
    lineHeight: rs(20),
  },
  retryBtn: {
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderRadius: RADIUS.pill,
    minHeight: TOUCH.md,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  retryText: {
    color: '#FFF',
    fontSize: FONT.md,
    fontWeight: '600',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    padding: SPACING.md,
  },
  bannerIcon: { fontSize: FONT.md, flexShrink: 0 },
  bannerText: { flex: 1, fontSize: FONT.sm, fontWeight: '500' },
  dismissIcon: { fontSize: FONT.sm, fontWeight: '600', flexShrink: 0 },
});