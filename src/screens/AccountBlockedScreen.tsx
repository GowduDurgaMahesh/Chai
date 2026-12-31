import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../constants/theme';
import { signOut } from '../services/supabase';
import { SPACING, FONT, RADIUS, TOUCH } from '../constants/responsive';
import { useStrings } from '../localization/LocalizationContext';

// Shown when the signed-in account is permanently blocked. The normal app
// screens stay closed. Signing out is the only action.
export default function AccountBlockedScreen() {
  const T = useTheme();
  const t = useStrings();
  const [busy, setBusy] = useState(false);

  const handleSignOut = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await signOut();
    } catch {
      // The session may already be gone.
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />
      <View style={[S.iconBox, { backgroundColor: T.endRed + '12' }]}>
        <Text style={[S.icon, { color: T.endRed }]}>!</Text>
      </View>
      <Text style={[S.title, { color: T.textPrimary }]}>{t.accountBlockedTitle}</Text>
      <Text style={[S.message, { color: T.textSecondary }]}>
        {t.accountBlockedBody}
      </Text>
      <TouchableOpacity
        style={[S.btn, { borderColor: T.divider, opacity: busy ? 0.6 : 1 }]}
        onPress={handleSignOut}
        disabled={busy}
        accessibilityRole="button"
        accessibilityLabel={t.signOut}
      >
        <Text style={[S.btnText, { color: T.textPrimary }]}>
          {busy ? t.signingOutLabel : t.signOut}
        </Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.xxxl,
    gap: SPACING.md,
  },
  iconBox: {
    width: 72,
    height: 72,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  icon: { fontSize: 34, fontWeight: '700' },
  title: {
    fontSize: FONT.xl,
    fontWeight: '600',
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  message: {
    fontSize: FONT.sm,
    textAlign: 'center',
    lineHeight: 21,
  },
  btn: {
    marginTop: SPACING.lg,
    borderWidth: 1.5,
    borderRadius: RADIUS.pill,
    minHeight: TOUCH.md,
    paddingHorizontal: SPACING.xxl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: FONT.md, fontWeight: '600' },
});
