import React from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, StyleSheet, StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rs } from '../constants/responsive';
import { useStrings, useLang, getLocaleTag } from '../localization/LocalizationContext';
import { privacyContent } from '../localization/privacyContent';

// ─── Content ──────────────────────────────────────────────────────────────────
const LEGAL_LAST_UPDATED = new Date(2026, 11, 28);

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function PrivacyScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();
  const { lang } = useLang();
  const content = privacyContent[lang];
  const lastUpdated = LEGAL_LAST_UPDATED.toLocaleDateString(getLocaleTag(lang), {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.headerSide}
          hitSlop={HIT_SLOP}
          accessibilityLabel={t.back}
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{t.privacyTitle}</Text>
        <View style={S.headerSide} />
      </View>

      {/* Legal review disclaimer */}
      <View style={[S.disclaimer, { backgroundColor: '#FEF9C3', borderBottomColor: '#FDE047' }]}>
        <Icon name={ICONS.warning} size={14} color='#854D0E' />
        <Text style={[S.disclaimerText, { color: '#854D0E' }]}>
          {t.legalDraftNotice}
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[S.scrollContent, { backgroundColor: T.bg }]}
      >
        {/* Title block */}
        <View style={S.titleBlock}>
          <Text style={[S.docTitle, { color: T.textPrimary }]}>{t.privacyTitle}</Text>
          <Text style={[S.docMeta, { color: T.textMuted }]}>{t.legalLastUpdated(lastUpdated)}</Text>
          <Text style={[S.docIntro, { color: T.textSecondary }]}>
            {content.intro}
          </Text>
        </View>

        {/* Divider */}
        <View style={[S.rule, { backgroundColor: T.divider }]} />

        {/* Sections */}
        {content.sections.map((section, index) => (
          <View key={index} style={S.section}>
            <Text style={[S.sectionHeading, { color: T.textPrimary }]}>
              {section.heading}
            </Text>
            <Text style={[S.sectionBody, { color: T.textSecondary }]}>
              {section.body}
            </Text>
          </View>
        ))}

        {/* Footer */}
        <View style={[S.footer, { borderTopColor: T.divider }]}>
          <Text style={[S.footerText, { color: T.textMuted }]}>
            {t.legalCopyright('2026')}
          </Text>
          <Text style={[S.footerText, { color: T.textMuted }]}>
            {t.legalLastUpdated(lastUpdated)}
          </Text>
        </View>

        <SafeAreaView edges={['bottom']} style={S.bottomPad} />
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerSide: { width: TOUCH.sm, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600',
    textAlign: 'center', letterSpacing: -0.2,
  },

  disclaimer: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm,
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  disclaimerText: { flex: 1, fontSize: FONT.xs, lineHeight: rs(18), fontWeight: '500' },

  scrollContent: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.xl },

  titleBlock: { gap: SPACING.sm, marginBottom: SPACING.lg },
  docTitle:   { fontSize: FONT.xxl, fontWeight: '700', letterSpacing: -0.3 },
  docMeta:    { fontSize: FONT.xs },
  docIntro:   { fontSize: FONT.sm, lineHeight: rs(22) },

  rule: { height: 1, marginBottom: SPACING.lg },

  section:        { marginBottom: SPACING.xl },
  sectionHeading: { fontSize: FONT.md, fontWeight: '700', marginBottom: SPACING.sm, letterSpacing: -0.1 },
  sectionBody:    { fontSize: FONT.sm, lineHeight: rs(22) },

  footer: {
    borderTopWidth: 1, paddingTop: SPACING.xl,
    marginTop: SPACING.sm, gap: rs(4), alignItems: 'center',
  },
  footerText: { fontSize: FONT.xs },
  bottomPad:  { height: SPACING.xl },
});
