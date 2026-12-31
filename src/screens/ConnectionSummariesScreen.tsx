import React, { useCallback, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, StyleSheet,
  StatusBar, RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme } from '../constants/theme';
import { getConnectionCallSummaries, deleteCallSummary, CallSummaryItem } from '../services/connections';
import { useStrings, useLang, getLocaleTag } from '../localization/LocalizationContext';
import { useConnectionStrings } from '../localization/connectionStrings';
import { Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

type Props = NativeStackScreenProps<RootStackParamList, 'ConnectionSummaries'>;

function formatDay(iso: string | null, locale: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString(locale, { day: '2-digit', month: 'short', year: 'numeric' })}, ` +
    `${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function ConnectionSummariesScreen({ route, navigation }: Props) {
  const { connectionId, contactName } = route.params;
  const T = useTheme();
  const t = useStrings();
  const c = useConnectionStrings();
  const { lang } = useLang();
  const locale = getLocaleTag(lang);

  const [rows, setRows] = useState<CallSummaryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<{ id: string; topic: string } | null>(null);

  const load = useCallback(async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else { setLoading(true); setError(''); }
    try {
      const data = await getConnectionCallSummaries(connectionId, 30);
      setRows(data);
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
            {c.callSummariesTitle}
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
            <Icon name={ICONS.document} size={30} color={T.textMuted} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{c.callSummariesEmpty}</Text>
          <Text style={[S.stateMsg, { color: T.textMuted }]}>{c.callSummariesEmptyHint}</Text>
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
          <View style={[S.privacyNote, { backgroundColor: T.surface }]}>
            <Icon name={ICONS.lock} size={14} color={T.textMuted} />
            <Text style={[S.privacyText, { color: T.textMuted }]}>{c.callSummariesPrivate}</Text>
          </View>

          {rows.map((item) => (
            <View
              key={item.id}
              style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}
            >
              <View style={S.cardHead}>
                <View style={[S.cardIcon, { backgroundColor: T.blue + '16' }]}>
                  <Icon name={ICONS.document} size={16} color={T.blue} />
                </View>
                <View style={S.cardHeadInfo}>
                  <Text style={[S.cardDateLabel, { color: T.textMuted }]}>{c.callSummaryFrom}</Text>
                  <Text style={[S.cardDate, { color: T.textPrimary }]} numberOfLines={1}>
                    {formatDay(item.generated_at, locale)}
                  </Text>
                </View>
              </View>

              {item.summary_text ? (
                <Text style={[S.summaryText, { color: T.textPrimary }]}>{item.summary_text}</Text>
              ) : null}

              {item.mood_detected ? (
                <View style={S.metaRow}>
                  <Text style={[S.metaLabel, { color: T.textMuted }]}>{c.callSummaryMood}</Text>
                  <View style={[S.chip, { backgroundColor: T.surface }]}>
                    <Text style={[S.chipText, { color: T.textSecondary }]}>{item.mood_detected}</Text>
                  </View>
                </View>
              ) : null}

              {item.topics && item.topics.length > 0 ? (
                <View style={S.topicsBlock}>
                  <Text style={[S.metaLabel, { color: T.textMuted }]}>{c.callSummaryTopics}</Text>
                  <View style={S.topicWrap}>
                    {item.topics.map((topic, i) => {
                      const hasDetail = !!item.topic_details && typeof item.topic_details[topic] === 'string';
                      const isOpen = expanded?.id === item.id && expanded?.topic === topic;
                      return (
                        <TouchableOpacity
                          key={`${item.id}-${i}`}
                          style={[S.chip, S.topicChip, { backgroundColor: T.blue + '14' }]}
                          onPress={() => {
                            if (!hasDetail) return;
                            setExpanded(isOpen ? null : { id: item.id, topic });
                          }}
                          activeOpacity={hasDetail ? 0.7 : 1}
                          accessibilityRole={hasDetail ? 'button' : 'text'}
                          accessibilityLabel={hasDetail ? c.openSummaryDetails(topic) : topic}
                        >
                          <Text style={[S.chipText, { color: T.blue }]}>{topic}</Text>
                          {hasDetail && (
                            <Icon name={ICONS.info} size={11} color={T.blue} />
                          )}
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                  {expanded?.id === item.id && item.topic_details && typeof item.topic_details[expanded.topic] === 'string' ? (
                    <View style={[S.topicDetail, { backgroundColor: T.surface }]}
                    >
                      <Text style={[S.topicDetailTitle, { color: T.textPrimary }]}>{expanded.topic}</Text>
                      <Text style={[S.topicDetailText, { color: T.textSecondary }]}>
                        {item.topic_details[expanded.topic]}
                      </Text>
                    </View>
                  ) : null}
                </View>
              ) : null}

              <TouchableOpacity
                style={[S.deleteBtn, { borderColor: T.endRed + '40' }]}
                onPress={() => {
                  Alert.alert(c.deleteSummaryTitle, c.deleteSummaryMsg, [
                    { text: t.cancel, style: 'cancel' },
                    {
                      text: t.delete_, style: 'destructive',
                      onPress: async () => {
                        try {
                          await deleteCallSummary(item.id);
                          setRows(prev => prev.filter(r => r.id !== item.id));
                          setExpanded(null);
                        } catch {
                          Alert.alert(c.deleteSummaryFailedTitle, c.deleteSummaryFailedMsg);
                        }
                      },
                    },
                  ]);
                }}
                activeOpacity={0.8}
              >
                <Icon name={ICONS.delete} size={14} color={T.endRed} />
                <Text style={[S.deleteBtnText, { color: T.endRed }]}>{t.delete_}</Text>
              </TouchableOpacity>
            </View>
          ))}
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
  listPad: { padding: SPACING.xl, paddingBottom: SPACING.xxxl, gap: SPACING.md },

  privacyNote: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
  },
  privacyText: { flex: 1, fontSize: FONT.xs, lineHeight: rs(16) },

  card: {
    borderRadius: RADIUS.lg, borderWidth: 1,
    padding: SPACING.lg, gap: SPACING.md,
  },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  cardIcon: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  cardHeadInfo: { flex: 1, minWidth: 0 },
  cardDateLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  cardDate: { fontSize: FONT.sm, fontWeight: '500', marginTop: rs(1) },
  summaryText: { fontSize: FONT.md, lineHeight: rs(22) },

  metaRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flexWrap: 'wrap' },
  metaLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  topicsBlock: { gap: SPACING.xs },
  topicWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs },
  chip: {
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.sm, paddingVertical: rs(3),
  },
  chipText: { fontSize: FONT.xs, fontWeight: '500' },
  topicChip: { flexDirection: 'row', alignItems: 'center', gap: rs(4) },
  topicDetail: {
    marginTop: SPACING.xs, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, gap: rs(2),
  },
  topicDetailTitle: { fontSize: FONT.sm, fontWeight: '600' },
  topicDetailText: { fontSize: FONT.sm, lineHeight: rs(18) },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: rs(4), alignSelf: 'flex-end',
    borderWidth: 1, borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.md, paddingVertical: rs(5),
  },
  deleteBtnText: { fontSize: FONT.xs, fontWeight: '600' },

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
