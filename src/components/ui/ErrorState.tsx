import React from 'react';
import {
  View, Text, TouchableOpacity, StyleSheet, ViewStyle,
} from 'react-native';
import { useTheme } from '../../constants/theme';
import { Icon, ICONS } from './index';
import { SPACING, FONT, RADIUS, TOUCH, rw, rs } from '../../constants/responsive';
import { useStrings } from '../../localization/LocalizationContext';

interface ErrorStateProps {
  title?: string;
  message?: string;
  iconName?: any;
  onRetry?: () => void;
  retryLabel?: string;
  style?: ViewStyle;
}

export default function ErrorState({
  title,
  message,
  iconName,
  onRetry,
  retryLabel,
  style,
}: ErrorStateProps) {
  const T = useTheme();
  const t = useStrings();
  const displayTitle = title ?? t.somethingWentWrong;
  const displayMessage = message ?? t.unexpectedError;
  const displayRetryLabel = retryLabel ?? t.tryAgainBtn;

  return (
    <View style={[S.container, style]}>
      <View style={[S.iconBox, { backgroundColor: T.endRed + '12' }]}>
        <Icon name={iconName || ICONS.warning} size={32} color={T.endRed} />
      </View>
      <Text style={[S.title, { color: T.textPrimary }]}>{displayTitle}</Text>
      <Text style={[S.message, { color: T.textMuted }]}>{displayMessage}</Text>
      {onRetry && (
        <TouchableOpacity
          style={[S.retryBtn, { backgroundColor: T.answerGreen }]}
          onPress={onRetry}
          activeOpacity={0.85}
          accessibilityLabel={displayRetryLabel}
          accessibilityRole="button"
        >
          <Icon name={ICONS.refresh} size={16} color="#FFF" />
          <Text style={S.retryText}>{displayRetryLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Empty state ──────────────────────────────────────────────────────────────
interface EmptyStateProps {
  title: string;
  message?: string;
  emoji?: string;
  iconName?: any;
  actionLabel?: string;
  onAction?: () => void;
  style?: ViewStyle;
}

export function EmptyState({
  title, message, emoji, iconName,
  actionLabel, onAction, style,
}: EmptyStateProps) {
  const T = useTheme();

  return (
    <View style={[S.container, style]}>
      <View style={[S.iconBox, { backgroundColor: T.surface }]}>
        {iconName ? (
          <Icon name={iconName} size={32} color={T.textMuted} />
        ) : emoji ? (
          <Text style={{ fontSize: rw(32) }}>{emoji}</Text>
        ) : (
          <Icon name={ICONS.info} size={32} color={T.textMuted} />
        )}
      </View>
      <Text style={[S.title, { color: T.textPrimary }]}>{title}</Text>
      {message && (
        <Text style={[S.message, { color: T.textMuted }]}>{message}</Text>
      )}
      {onAction && actionLabel && (
        <TouchableOpacity
          style={[S.retryBtn, { backgroundColor: T.answerGreen }]}
          onPress={onAction}
          activeOpacity={0.85}
          accessibilityLabel={actionLabel}
          accessibilityRole="button"
        >
          <Text style={S.retryText}>{actionLabel}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Offline state ────────────────────────────────────────────────────────────
export function OfflineState({ onRetry }: { onRetry?: () => void }) {
  const T = useTheme();
  const t = useStrings();
  return (
    <View style={S.container}>
      <View style={[S.iconBox, { backgroundColor: T.surface }]}>
        <Icon name={ICONS.offline} size={32} color={T.textMuted} />
      </View>
      <Text style={[S.title, { color: T.textPrimary }]}>{t.noConnection}</Text>
      <Text style={[S.message, { color: T.textMuted }]}>
        {t.checkInternet}
      </Text>
      {onRetry && (
        <TouchableOpacity
          style={[S.retryBtn, { backgroundColor: T.blue }]}
          onPress={onRetry}
          activeOpacity={0.85}
          accessibilityLabel={t.offlineRetry}
          accessibilityRole="button"
        >
          <Icon name={ICONS.refresh} size={16} color="#FFF" />
          <Text style={S.retryText}>{t.offlineRetry}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Inline error banner ──────────────────────────────────────────────────────
interface ErrorBannerProps {
  message: string;
  onDismiss?: () => void;
  style?: ViewStyle;
}

export function ErrorBanner({ message, onDismiss, style }: ErrorBannerProps) {
  const T = useTheme();
  const t = useStrings();
  if (!message) return null;
  return (
    <View style={[
      S.banner,
      { backgroundColor: T.endRed + '14', borderColor: T.endRed + '35' },
      style,
    ]}>
      <Icon name={ICONS.warning} size={16} color={T.endRed} />
      <Text style={[S.bannerText, { color: T.endRed }]} numberOfLines={3}>
        {message}
      </Text>
      {onDismiss && (
        <TouchableOpacity
          onPress={onDismiss}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={t.close}
        >
          <Icon name={ICONS.close} size={16} color={T.endRed} />
        </TouchableOpacity>
      )}
    </View>
  );
}

// ─── Success banner ───────────────────────────────────────────────────────────
export function SuccessBanner({ message, style }: { message: string; style?: ViewStyle }) {
  const T = useTheme();
  if (!message) return null;
  return (
    <View style={[
      S.banner,
      { backgroundColor: T.answerGreen + '14', borderColor: T.answerGreen + '35' },
      style,
    ]}>
      <Icon name={ICONS.check} size={16} color={T.answerGreen} />
      <Text style={[S.bannerText, { color: T.answerGreen }]} numberOfLines={2}>
        {message}
      </Text>
    </View>
  );
}

const S = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl,
    paddingHorizontal: SPACING.xxxl,
    gap: SPACING.md,
  },
  iconBox: {
    width: rw(64), height: rw(64), borderRadius: rw(32),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xs,
  },
  title: { fontSize: FONT.xl, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
  message: { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(20) },
  retryBtn: {
    marginTop: SPACING.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
    minHeight: TOUCH.md,
  },
  retryText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  banner: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md,
  },
  bannerText: { flex: 1, fontSize: FONT.sm, fontWeight: '500' },
});