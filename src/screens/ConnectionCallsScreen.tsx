import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  StatusBar, RefreshControl, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { getConnectionCallHistory, CallHistoryItem } from '../services/connections';
import { getConnectionSafetyNotices } from '../services/safety';
import { useSafetyStrings } from '../localization/safetyStrings';
import { useStrings, useLang, getLocaleTag } from '../localization/LocalizationContext';
import {
  useConnectionStrings, callStatusLabel, isUnansweredCallStatus,
} from '../localization/connectionStrings';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'ConnectionCalls'>;

function formatWhen(iso: string, locale: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}, ` +
    `${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

function formatDuration(secs: number): string {
  if (!secs) return '0:00';
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function ConnectionCallsScreen({ route, navigation }: Props) {
  const { connectionId, contactName } = route.params;
  const T = useTheme();
  const t = useStrings();
  const c = useConnectionStrings();
  const s = useSafetyStrings();
  const { lang } = useLang();
  const locale = getLocaleTag(lang);

  const [rows, setRows] = useState<CallHistoryItem[]>([]);
  const [notices, setNotices] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else { setLoading(true); setError(''); }
    try {
      const data = await getConnectionCallHistory(connectionId, 50);
      setRows(data);
      try {
        const noticeMap = await getConnectionSafetyNotices(connectionId);
        setNotices(Object.fromEntries(Object.keys(noticeMap).map(k => [k, true])));
      } catch {
        setNotices({});
      }
      setError('');
    } catch (err: any) {
      setError(err?.message || c.requestFailed);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [connectionId, c.requestFailed]);

  useFocusEffect(
    useCallback(() => { load(false); }, [load])
  );

  const avatarColor = getAvatarColor(contactName || c.unknownName);
  const initials = (contactName || '?').split(' ').filter(Boolean)
    .map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';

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
        <View style={S.headerCenter}>
          <Text style={[S.headerTitle, { color: T.textPrimary }]} numberOfLines={1}>
            {c.callHistoryTitle}
          </Text>
          <Text style={[S.headerSub, { color: T.textMuted }]} numberOfLines={1}>
            {contactName}
          </Text>
        </View>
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
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{c.requestFailed}</Text>
          <Text style={[S.stateMsg, { color: T.textMuted }]}>{c.loadFailedHint}</Text>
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
      ) : rows.length === 0 ? (
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.surface }]}>
            <Icon name={ICONS.history} size={30} color={T.textMuted} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{c.callHistoryEmpty}</Text>
          <Text style={[S.stateMsg, { color: T.textMuted }]}>{c.callHistoryEmptyHint}</Text>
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
          <View style={[S.personRow, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            <View style={[S.avatar, { backgroundColor: avatarColor }]}>
              <Text style={S.avatarText}>{initials}</Text>
            </View>
            <Text style={[S.personName, { color: T.textPrimary }]} numberOfLines={1}>{contactName}</Text>
          </View>

          <View style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            {rows.map((item, index) => {
              const bad = isUnansweredCallStatus(item.status);
              const iconColor = bad ? T.endRed : T.answerGreen;
              const iconBg = bad ? T.endRed + '15' : T.answerGreen + '15';
              const iconName = bad
                ? ICONS.callMissed
                : item.direction === 'incoming' ? ICONS.callIncoming : ICONS.callOutgoing;
              const label = callStatusLabel(item.status, c);
              const directionLabel = item.direction === 'incoming' ? c.incomingCall : c.outgoingCall;
              const voiceOwner =
                item.voice_owner_relationship === 'my_voice' ? c.callVoiceOwnerMe
                  : item.voice_owner_relationship === 'their_voice' ? c.callVoiceOwnerThem
                    : '';
              const safety =
                item.safety_state === 'blocked' ? c.callSafetyBlocked
                  : item.safety_state === 'flagged' ? c.callSafetyFlagged
                    : '';
              const hasNotice = !!notices[item.call_id];
              const seconds = item.duration_seconds ?? 0;
              const showDuration = item.status === 'completed' || seconds > 0;
              const isLast = index === rows.length - 1;

              const body = (
                <>
                  <View style={[S.rowIcon, { backgroundColor: iconBg }]}>
                    <Icon name={iconName} size={16} color={iconColor} />
                  </View>
                  <View style={S.rowInfo}>
                    <Text style={[S.rowTitle, { color: T.textPrimary }]} numberOfLines={1}>{label}</Text>
                    <Text style={[S.rowDate, { color: T.textMuted }]} numberOfLines={1}>
                      {formatWhen(item.initiated_at, locale)} · {directionLabel}
                      {voiceOwner ? ` · ${voiceOwner}` : ''}
                    </Text>
                    {safety ? (
                      <View style={[S.safetyBadge, { backgroundColor: T.endRed + '14' }]}>
                        <Text style={[S.safetyBadgeText, { color: T.endRed }]}>{safety}</Text>
                      </View>
                    ) : null}
                    {hasNotice ? (
                      <View style={[S.noticeBox, { backgroundColor: T.endRed + '10', borderColor: T.endRed + '30' }]}>
                        <Icon name={ICONS.shield} size={12} color={T.endRed} />
                        <Text style={[S.noticeText, { color: T.textPrimary }]} numberOfLines={3}>
                          {s.alertTitle}: {s.alertBody}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={S.rowRight}>
                    <Text style={[S.rowDuration, { color: T.textSecondary }]}>
                      {showDuration ? formatDuration(seconds) : '—'}
                    </Text>
                    {item.has_summary ? (
                      <View style={[S.summaryBadge, { backgroundColor: T.blue + '16' }]}>
                        <Icon name={ICONS.document} size={11} color={T.blue} />
                        <Text style={[S.summaryBadgeText, { color: T.blue }]}>{c.hasSummaryBadge}</Text>
                      </View>
                    ) : null}
                  </View>
                </>
              );

              if (item.has_summary) {
                return (
                  <TouchableOpacity
                    key={item.call_id}
                    style={[S.row, !isLast && { borderBottomWidth: 1, borderBottomColor: T.divider }]}
                    onPress={() => navigation.navigate('ConnectionSummaries', { connectionId, contactName })}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={`${label}, ${c.viewCallSummaries}`}
                  >
                    {body}
                    <Icon name={ICONS.forward} size={16} color={T.textMuted} />
                  </TouchableOpacity>
                );
              }

              return (
                <View
                  key={item.call_id}
                  style={[S.row, !isLast && { borderBottomWidth: 1, borderBottomColor: T.divider }]}
                >
                  {body}
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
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
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.2 },
  headerSub: { fontSize: FONT.xs, marginTop: rs(1) },

  list: { flex: 1 },
  listPad: { padding: SPACING.xl, paddingBottom: SPACING.xxxl, gap: SPACING.lg },

  personRow: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    borderRadius: RADIUS.lg, borderWidth: 1,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
  },
  avatar: {
    width: rw(44), height: rw(44), borderRadius: rw(22),
    alignItems: 'center', justifyContent: 'center',
  },
  avatarText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '700' },
  personName: { flex: 1, fontSize: FONT.lg, fontWeight: '600' },

  card: { borderRadius: RADIUS.lg, borderWidth: 1, overflow: 'hidden' },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md, minHeight: TOUCH.md,
  },
  rowIcon: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  rowInfo: { flex: 1, minWidth: 0 },
  rowTitle: { fontSize: FONT.md, fontWeight: '500' },
  rowDate: { fontSize: FONT.xs, marginTop: rs(2) },
  rowRight: { alignItems: 'flex-end', gap: rs(4), flexShrink: 0 },
  rowDuration: { fontSize: FONT.sm, fontWeight: '500' },
  summaryBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rs(3),
    borderRadius: RADIUS.pill, paddingHorizontal: rs(6), paddingVertical: rs(2),
  },
  summaryBadgeText: { fontSize: FONT.xs, fontWeight: '600' },
  safetyBadge: {
    alignSelf: 'flex-start', marginTop: rs(4),
    borderRadius: RADIUS.pill, paddingHorizontal: rs(6), paddingVertical: rs(2),
  },
  safetyBadgeText: { fontSize: FONT.xs, fontWeight: '600' },
  noticeBox: {
    flexDirection: 'row', alignItems: 'flex-start', gap: rs(4),
    marginTop: rs(6), borderRadius: RADIUS.sm, borderWidth: 1,
    paddingHorizontal: rs(6), paddingVertical: rs(5),
  },
  noticeText: { flex: 1, fontSize: FONT.xs, lineHeight: rs(16), fontWeight: '500' },

  stateWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: SPACING.xxxl, gap: SPACING.md,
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
});
