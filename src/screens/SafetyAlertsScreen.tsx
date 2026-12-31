import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet, StatusBar,
  RefreshControl, ActivityIndicator, Modal, TextInput,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../constants/theme';
import { getMySafetyAlerts, submitSafetyAppeal, MySafetyAlert } from '../services/safety';
import { useStrings, useLang, getLocaleTag } from '../localization/LocalizationContext';
import { useSafetyStrings } from '../localization/safetyStrings';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'SafetyAlerts'>;

function formatWhen(iso: string | null, locale: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}, ` +
    `${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function SafetyAlertsScreen({ navigation }: Props) {
  const T = useTheme();
  const t = useStrings();
  const s = useSafetyStrings();
  const { lang } = useLang();
  const locale = getLocaleTag(lang);

  const [alerts, setAlerts] = useState<MySafetyAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [appealTarget, setAppealTarget] = useState<MySafetyAlert | null>(null);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else { setLoading(true); setError(''); }
    try {
      const data = await getMySafetyAlerts();
      setAlerts(data);
      setError('');
    } catch {
      setError(s.loadFailed);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [s.loadFailed]);

  useFocusEffect(
    useCallback(() => { load(false); }, [load])
  );

  const openAppeal = (alert: MySafetyAlert) => {
    setAppealTarget(alert);
    setNotes('');
    setFormError('');
  };

  const closeAppeal = () => {
    if (sending) return;
    setAppealTarget(null);
    setNotes('');
    setFormError('');
  };

  const handleSubmitAppeal = async () => {
    if (!appealTarget || sending) return;
    const clean = notes.trim();
    if (!clean) {
      setFormError(s.appealNotesRequired);
      return;
    }
    setSending(true);
    setFormError('');
    try {
      await submitSafetyAppeal(appealTarget.id, clean);
      const targetId = appealTarget.id;
      setAlerts(prev => prev.map(a =>
        a.id === targetId
          ? { ...a, state: 'appealed' as const, appeal_status: 'pending' as const, appealed_at: new Date().toISOString() }
          : a
      ));
      setAppealTarget(null);
      setNotes('');
      setNotice(s.appealSent);
    } catch (err: any) {
      const code = err?.code;
      if (code === 'APPEAL_NOT_ALLOWED') setFormError(s.appealNotAllowed);
      else if (code === 'APPEAL_ALREADY_SUBMITTED') setFormError(s.appealAlreadySubmitted);
      else if (code === 'APPEAL_NOTES_REQUIRED') setFormError(s.appealNotesRequired);
      else setFormError(s.appealFailed);
    } finally {
      setSending(false);
    }
  };

  const stateLabel = (alert: MySafetyAlert): string => {
    switch (alert.state) {
      case 'appealed': return s.stateAppealed;
      case 'upheld': return s.stateUpheld;
      case 'overturned': return s.stateOverturned;
      default: return s.stateIssued;
    }
  };

  const stateColor = (alert: MySafetyAlert): string => {
    switch (alert.state) {
      case 'appealed': return T.blue;
      case 'upheld': return T.endRed;
      case 'overturned': return T.answerGreen;
      default: return T.endRed;
    }
  };

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'left', 'right']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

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
        <Text style={[S.headerTitle, { color: T.textPrimary }]} numberOfLines={1}>
          {s.safetyAlertsTitle}
        </Text>
        <View style={S.headerSide} />
      </View>

      {loading ? (
        <View style={S.stateWrap}>
          <ActivityIndicator size="large" color={T.answerGreen} />
        </View>
      ) : error ? (
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.endRed + '12' }]}>
            <Icon name={ICONS.warning} size={30} color={T.endRed} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{s.loadFailed}</Text>
          <TouchableOpacity
            style={[S.stateBtn, { backgroundColor: T.answerGreen }]}
            onPress={() => load(false)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={t.retry}
          >
            <Text style={S.stateBtnText}>{t.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={S.list}
          contentContainerStyle={S.listPad}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={T.answerGreen}
              colors={[T.answerGreen]}
            />
          }
        >
          {notice ? (
            <View style={[S.noticeBanner, { backgroundColor: T.answerGreen + '12', borderColor: T.answerGreen + '30' }]}>
              <Icon name={ICONS.checkmark} size={16} color={T.answerGreen} />
              <Text style={[S.noticeBannerText, { color: T.answerGreen }]}>{notice}</Text>
            </View>
          ) : null}

          {alerts.length === 0 ? (
            <View style={S.emptyWrap}>
              <View style={[S.stateIconBox, { backgroundColor: T.surface }]}>
                <Icon name={ICONS.shield} size={30} color={T.textMuted} />
              </View>
              <Text style={[S.stateTitle, { color: T.textPrimary }]}>{s.noAlertsTitle}</Text>
              <Text style={[S.stateMsg, { color: T.textMuted }]}>{s.noAlertsHint}</Text>
            </View>
          ) : (
            <>
              {alerts.map(alert => {
                const label = stateLabel(alert);
                const color = stateColor(alert);
                const canAppeal =
                  alert.appeal_allowed && alert.appeal_status === 'none' && alert.state === 'issued';

                return (
                  <View
                    key={alert.id}
                    style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}
                  >
                    <View style={S.cardHead}>
                      <View style={[S.iconBox, { backgroundColor: T.endRed + '12' }]}>
                        <Icon name={ICONS.shield} size={20} color={T.endRed} />
                      </View>
                      <View style={S.headInfo}>
                        <Text style={[S.cardTitle, { color: T.textPrimary }]}>{s.alertTitle}</Text>
                        <Text style={[S.cardDate, { color: T.textMuted }]} numberOfLines={1}>
                          {formatWhen(alert.created_at, locale)}
                        </Text>
                      </View>
                      <View style={[S.stateBadge, { backgroundColor: color + '16' }]}>
                        <Text style={[S.stateBadgeText, { color }]}>{label}</Text>
                      </View>
                    </View>

                    <Text style={[S.body, { color: T.textSecondary }]}>{s.alertBody}</Text>

                    <View style={[S.metaRow, { borderTopColor: T.divider }]}>
                      <Text style={[S.metaText, { color: T.textMuted }]}>
                        {s.alertCount(alert.alert_number)}
                      </Text>
                    </View>

                    {alert.resulted_in_block ? (
                      <View style={[S.blockBox, { backgroundColor: T.endRed + '10', borderColor: T.endRed + '30' }]}>
                        <Icon name={ICONS.warning} size={15} color={T.endRed} />
                        <Text style={[S.blockText, { color: T.endRed }]}>{s.thirdAlertBlocked}</Text>
                      </View>
                    ) : null}

                    {alert.appeal_status === 'pending' ? (
                      <Text style={[S.appealNote, { color: T.blue }]}>{s.appealPending}</Text>
                    ) : alert.appeal_status === 'approved' ? (
                      <Text style={[S.appealNote, { color: T.answerGreen }]}>{s.appealApproved}</Text>
                    ) : alert.appeal_status === 'rejected' ? (
                      <Text style={[S.appealNote, { color: T.endRed }]}>{s.appealRejected}</Text>
                    ) : canAppeal ? (
                      <TouchableOpacity
                        style={[S.appealBtn, { borderColor: T.answerGreen }]}
                        onPress={() => openAppeal(alert)}
                        activeOpacity={0.8}
                        accessibilityRole="button"
                        accessibilityLabel={s.appeal}
                      >
                        <Text style={[S.appealBtnText, { color: T.answerGreen }]}>{s.appeal}</Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                );
              })}

              <Text style={[S.footerInfo, { color: T.textMuted }]}>{s.appealInfo}</Text>
            </>
          )}
        </ScrollView>
      )}

      {/* Appeal sheet */}
      <Modal
        visible={!!appealTarget}
        transparent
        animationType="slide"
        statusBarTranslucent
        onRequestClose={closeAppeal}
      >
        <View style={S.overlay}>
          <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={closeAppeal} />
          <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <SafeAreaView
              edges={['bottom']}
              style={[S.sheet, { backgroundColor: T.navBg }]}
              onStartShouldSetResponder={() => true}
            >
              <View style={[S.sheetHandle, { backgroundColor: T.divider }]} />
              <Text style={[S.sheetTitle, { color: T.textPrimary }]}>{s.appealTitle}</Text>
              <Text style={[S.sheetHint, { color: T.textSecondary }]}>{s.appealHint}</Text>
              <TextInput
                style={[S.input, { color: T.textPrimary, borderColor: T.divider, backgroundColor: T.bg }]}
                value={notes}
                onChangeText={text => {
                  setNotes(text);
                  if (formError) setFormError('');
                }}
                placeholder={s.appealPlaceholder}
                placeholderTextColor={T.textMuted}
                multiline
                maxLength={2000}
                editable={!sending}
                textAlignVertical="top"
              />
              {formError ? (
                <Text style={[S.formError, { color: T.endRed }]}>{formError}</Text>
              ) : null}
              <View style={S.modalActions}>
                <TouchableOpacity
                  style={[S.modalBtn, { borderColor: T.divider }]}
                  onPress={closeAppeal}
                  disabled={sending}
                  accessibilityRole="button"
                >
                  <Text style={[S.modalBtnText, { color: T.textSecondary }]}>{t.cancel}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    S.modalBtn,
                    { backgroundColor: T.answerGreen, borderColor: T.answerGreen, opacity: sending ? 0.6 : 1 },
                  ]}
                  onPress={handleSubmitAppeal}
                  disabled={sending}
                  accessibilityRole="button"
                  accessibilityLabel={s.submitAppeal}
                >
                  {sending ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={[S.modalBtnText, { color: '#FFF' }]}>{s.submitAppeal}</Text>
                  )}
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerSide: { width: TOUCH.sm, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },

  list: { flex: 1 },
  listPad: { padding: SPACING.xl, paddingBottom: SPACING.xxxl, gap: SPACING.lg },

  noticeBanner: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.lg, borderWidth: 1,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
  },
  noticeBannerText: { flex: 1, fontSize: FONT.sm, fontWeight: '500' },

  card: { borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg, gap: SPACING.md },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  iconBox: {
    width: rw(38), height: rw(38), borderRadius: rw(19),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  headInfo: { flex: 1, minWidth: 0 },
  cardTitle: { fontSize: FONT.md, fontWeight: '600' },
  cardDate: { fontSize: FONT.xs, marginTop: rs(2) },
  stateBadge: {
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.sm,
    paddingVertical: rs(4), flexShrink: 0,
  },
  stateBadgeText: { fontSize: FONT.xs, fontWeight: '600' },
  body: { fontSize: FONT.sm, lineHeight: rs(20) },
  metaRow: { borderTopWidth: 1, paddingTop: SPACING.sm },
  metaText: { fontSize: FONT.xs, fontWeight: '500' },

  blockBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm,
    borderRadius: RADIUS.md, borderWidth: 1, padding: SPACING.md,
  },
  blockText: { flex: 1, fontSize: FONT.sm, fontWeight: '500', lineHeight: rs(19) },

  appealNote: { fontSize: FONT.sm, fontWeight: '500' },
  appealBtn: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS.pill, borderWidth: 1.5,
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm,
    minHeight: TOUCH.sm, justifyContent: 'center',
  },
  appealBtnText: { fontSize: FONT.sm, fontWeight: '600' },

  footerInfo: { fontSize: FONT.xs, lineHeight: rs(18), textAlign: 'center' },

  stateWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: SPACING.xxxl, gap: SPACING.md,
  },
  emptyWrap: {
    alignItems: 'center', justifyContent: 'center',
    paddingVertical: SPACING.xxxl, gap: SPACING.md,
  },
  stateIconBox: {
    width: rw(60), height: rw(60), borderRadius: rw(30),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm,
  },
  stateTitle: { fontSize: FONT.xl, fontWeight: '600', textAlign: 'center' },
  stateMsg: { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(20) },
  stateBtn: {
    marginTop: SPACING.sm, borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.xxl, paddingVertical: SPACING.md, minHeight: TOUCH.md,
  },
  stateBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },

  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl,
    paddingHorizontal: SPACING.xl, paddingBottom: SPACING.xl, maxHeight: '85%',
  },
  sheetHandle: {
    width: rw(36), height: rs(4), borderRadius: rs(2),
    alignSelf: 'center', marginVertical: SPACING.md,
  },
  sheetTitle: { fontSize: FONT.xl, fontWeight: '600', marginBottom: SPACING.sm, letterSpacing: -0.2 },
  sheetHint: { fontSize: FONT.sm, lineHeight: rs(19), marginBottom: SPACING.md },
  input: {
    minHeight: rs(110), maxHeight: rs(200),
    borderRadius: RADIUS.md, borderWidth: 1,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
    fontSize: FONT.md,
  },
  formError: { fontSize: FONT.sm, marginTop: SPACING.sm },
  modalActions: { flexDirection: 'row', gap: SPACING.md, marginTop: SPACING.lg },
  modalBtn: {
    flex: 1, borderWidth: 1.5, borderRadius: RADIUS.pill,
    minHeight: TOUCH.md, alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  modalBtnText: { fontSize: FONT.md, fontWeight: '600' },
});
