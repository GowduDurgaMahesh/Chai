import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Image,
  StyleSheet, StatusBar, TextInput, RefreshControl, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme, getAvatarColor } from '../constants/theme';
import {
  getMyConnections, respondConnection, cancelConnectionRequest, isCallable, getMyPlan,
  ConnectionProfile,
} from '../services/connections';
import { getAvatarPublicUrl } from '../services/profile';
import { useStrings } from '../localization/LocalizationContext';
import { useConnectionStrings, connectionActionError } from '../localization/connectionStrings';
import { useShareStrings } from '../localization/shareStrings';
import { Icon, ICONS } from '../components/ui';
import {
  SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs,
} from '../constants/responsive';

function initialsOf(name: string): string {
  return name.split(' ').filter(Boolean)
    .map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

export default function ContactsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();
  const c = useConnectionStrings();
  const sh = useShareStrings();

  const [rows, setRows]           = useState<ConnectionProfile[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]       = useState('');
  const [loadError, setLoadError] = useState('');
  const [busyId, setBusyId]       = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => { load(false); }, [])
  );

  const load = async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else { setLoading(true); setLoadError(''); }

    try {
      const data = await getMyConnections();
      setRows(data);
      setLoadError('');
    } catch (err: any) {
      setLoadError(err?.message ?? c.requestFailed);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleApprove = useCallback(async (row: ConnectionProfile) => {
    setBusyId(row.connection_id);
    try {
      await respondConnection(row.connection_id, true);
      await load(true);
    } catch (err: any) {
      Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
    } finally {
      setBusyId(null);
    }
  }, [c]);

  const handleReject = useCallback((row: ConnectionProfile) => {
    Alert.alert(c.rejectTitle, c.rejectMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.reject,
        style: 'destructive',
        onPress: async () => {
          setBusyId(row.connection_id);
          try {
            await respondConnection(row.connection_id, false);
            await load(true);
          } catch (err: any) {
            Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }, [c, t.cancel]);

  const handleCancel = useCallback((row: ConnectionProfile) => {
    Alert.alert(c.cancelRequestTitle, c.cancelRequestMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.cancelRequest,
        style: 'destructive',
        onPress: async () => {
          setBusyId(row.connection_id);
          try {
            await cancelConnectionRequest(row.connection_id);
            await load(true);
          } catch (err: any) {
            Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }, [c, t.cancel]);

  const handleCallPress = useCallback(async (row: ConnectionProfile) => {
    if (!isCallable(row)) {
      navigation.navigate('ContactDetails', { connectionId: row.connection_id });
      return;
    }
    const plan = await getMyPlan();
    navigation.navigate('Dialing', {
      personaKey:  'friend',
      situation: {
        id:    'custom',
        label: 'Just wanted to hear your voice',
        emoji: '📞',
      },
      moodKey:      'calm',
      callType:     'listen',
      connectionId: row.connection_id,
      contactName:  row.peer_name || 'Unknown',
      plan,
    });
  }, [navigation]);

  const q = search.trim().toLowerCase();
  const matches = useCallback((row: ConnectionProfile) => {
    if (!q) return true;
    return (row.peer_name || '').toLowerCase().includes(q)
      || (row.peer_contact_id || '').toLowerCase().includes(q);
  }, [q]);

  const incoming = useMemo(
    () => rows.filter(r => r.status === 'pending' && r.direction === 'incoming' && matches(r)),
    [rows, matches]
  );
  const outgoing = useMemo(
    () => rows.filter(r => r.status === 'pending' && r.direction === 'outgoing' && matches(r)),
    [rows, matches]
  );
  const active = useMemo(
    () => rows.filter(r => r.status === 'active' && matches(r)),
    [rows, matches]
  );
  const blocked = useMemo(
    () => rows.filter(r => r.status === 'blocked' && matches(r)),
    [rows, matches]
  );

  const voiceLine = (row: ConnectionProfile): { text: string; color: string } => {
    if (row.peer_granted_me_voice && row.peer_voice_available) return { text: c.voiceGranted, color: T.answerGreen };
    if (row.my_voice_request_pending) return { text: c.voiceRequestPending, color: T.textMuted };
    if (row.peer_voice_available) return { text: c.voiceNotShared, color: T.textMuted };
    return { text: c.voiceUnavailable, color: T.textMuted };
  };

  const renderRow = (row: ConnectionProfile, isLast: boolean) => {
    const name = row.peer_name || 'Unknown';
    const avatarUrl = getAvatarPublicUrl(row.peer_avatar_path);
    const color = getAvatarColor(name);
    const busy = busyId === row.connection_id;
    const canCall = isCallable(row);
    const voice = voiceLine(row);

    let subtitle = '';
    let subtitleColor: string = T.textMuted;
    if (row.status === 'active') {
      subtitle = voice.text;
      subtitleColor = voice.color;
    } else if (row.status === 'pending') {
      subtitle = row.direction === 'incoming' ? c.incomingRequest : c.waitingApproval;
    } else if (row.status === 'blocked') {
      subtitle = c.blockedLabel;
      subtitleColor = T.endRed;
    }

    return (
      <View
        key={row.connection_id}
        style={[
          S.row,
          !isLast && { borderBottomWidth: 1, borderBottomColor: T.divider },
        ]}
      >
        <TouchableOpacity
          style={S.rowMain}
          onPress={() => navigation.navigate('ContactDetails', { connectionId: row.connection_id })}
          activeOpacity={0.7}
          accessibilityLabel={name}
        >
          <View style={[S.avatar, { backgroundColor: color }]}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={S.avatarImg} />
            ) : (
              <Text style={S.avatarText}>{initialsOf(name)}</Text>
            )}
          </View>
          <View style={S.info}>
            <Text style={[S.name, { color: T.textPrimary }]} numberOfLines={1}>{name}</Text>
            <Text style={[S.sub, { color: subtitleColor }]} numberOfLines={1}>{subtitle}</Text>
          </View>
        </TouchableOpacity>

        {row.status === 'pending' && row.direction === 'incoming' ? (
          <View style={S.rowActions}>
            {busy ? (
              <ActivityIndicator size="small" color={T.answerGreen} />
            ) : (
              <>
                <TouchableOpacity
                  style={[S.smallBtn, { backgroundColor: T.answerGreen }]}
                  onPress={() => handleApprove(row)}
                  activeOpacity={0.85}
                  accessibilityRole="button"
                  accessibilityLabel={c.approve}
                >
                  <Text style={S.smallBtnTextPrimary}>{c.approve}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[S.smallBtn, { backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider }]}
                  onPress={() => handleReject(row)}
                  activeOpacity={0.8}
                  accessibilityRole="button"
                  accessibilityLabel={c.reject}
                >
                  <Text style={[S.smallBtnText, { color: T.textSecondary }]}>{c.reject}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : row.status === 'pending' && row.direction === 'outgoing' ? (
          <View style={S.rowActions}>
            {busy ? (
              <ActivityIndicator size="small" color={T.answerGreen} />
            ) : (
              <TouchableOpacity
                style={[S.smallBtn, { backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider }]}
                onPress={() => handleCancel(row)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={c.cancelRequest}
              >
                <Text style={[S.smallBtnText, { color: T.textSecondary }]}>{c.cancelRequest}</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : row.status === 'active' ? (
          <TouchableOpacity
            style={[
              S.callBtn,
              { backgroundColor: canCall ? T.answerGreen + '15' : T.surface },
            ]}
            onPress={() => handleCallPress(row)}
            activeOpacity={0.7}
            hitSlop={HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel={`${t.call} ${name}`}
          >
            <Icon name={ICONS.call} size={16} color={canCall ? T.answerGreen : T.textMuted} />
          </TouchableOpacity>
        ) : (
          <Icon name={ICONS.forward} size={18} color={T.textMuted} />
        )}
      </View>
    );
  };

  const hasAny = active.length > 0 || incoming.length > 0 || outgoing.length > 0 || blocked.length > 0;
  const hasRows = rows.some(r => r.status === 'pending' || r.status === 'active' || r.status === 'blocked');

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
          accessibilityLabel="Go back"
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{c.connectionsTitle}</Text>
        <TouchableOpacity
          style={S.headerSide}
          onPress={() => navigation.navigate('ShareContact')}
          hitSlop={HIT_SLOP}
          accessibilityLabel={sh.shareContactCta}
          accessibilityRole="button"
        >
          <Icon name={ICONS.share} size={22} color={T.answerGreen} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      {!loading && !loadError && hasRows && (
        <View style={[S.searchWrap, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
          <View style={[S.searchBox, { backgroundColor: T.searchBg }]}>
            <Icon name={ICONS.search} size={16} color={T.textMuted} />
            <TextInput
              style={[S.searchInput, { color: T.textPrimary }]}
              placeholder={c.searchConnections}
              placeholderTextColor={T.textMuted}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} hitSlop={HIT_SLOP}>
                <Icon name={ICONS.close} size={16} color={T.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Make a Call banner */}
      {!loading && !loadError && hasRows && !search.trim() && (
        <TouchableOpacity
          style={[S.makeCallCard, { backgroundColor: T.answerGreen }]}
          onPress={() => navigation.navigate('Setup')}
          activeOpacity={0.85}
        >
          <View style={S.makeCallIconBox}>
            <Icon name={ICONS.call} size={20} color="#FFF" />
          </View>
          <View style={S.makeCallText}>
            <Text style={S.makeCallTitle}>{t.makeACall}</Text>
            <Text style={S.makeCallSub}>{t.startAIConversation}</Text>
          </View>
          <Icon name={ICONS.forward} size={18} color="rgba(255,255,255,0.7)" />
        </TouchableOpacity>
      )}

      {/* Body */}
      {loading ? (
        <View style={S.bodyWrap}>
          {[1, 2, 3, 4].map(i => (
            <View key={i} style={[S.row, { borderBottomColor: T.divider, borderBottomWidth: 1 }]}>
              <View style={S.rowMain}>
                <View style={[S.avatar, { backgroundColor: T.surface }]} />
                <View style={S.skelLines}>
                  <View style={[S.skelLine1, { backgroundColor: T.surface }]} />
                  <View style={[S.skelLine2, { backgroundColor: T.surface }]} />
                </View>
              </View>
            </View>
          ))}
        </View>
      ) : loadError ? (
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.endRed + '12' }]}>
            <Icon name={ICONS.warning} size={32} color={T.endRed} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{c.requestFailed}</Text>
          <Text style={[S.stateMsg, { color: T.textMuted }]}>{loadError}</Text>
          <TouchableOpacity
            style={[S.stateBtn, { backgroundColor: T.answerGreen }]}
            onPress={() => load(false)}
            activeOpacity={0.85}
          >
            <Text style={S.stateBtnText}>{t.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : !hasRows ? (
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.surface }]}>
            <Icon name={ICONS.contactsOut} size={32} color={T.textMuted} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{c.noConnectionsYet}</Text>
          <Text style={[S.stateMsg, { color: T.textMuted }]}>{c.noConnectionsHint}</Text>
          <TouchableOpacity
            style={[S.stateBtn, { backgroundColor: T.answerGreen }]}
            onPress={() => navigation.navigate('ShareContact')}
            activeOpacity={0.85}
          >
            <Text style={S.stateBtnText}>{sh.shareContactCta}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={[S.list, { backgroundColor: T.navBg }]}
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
          {incoming.length > 0 && (
            <>
              <Text style={[S.sectionLabel, { color: T.textMuted }]}>
                {c.requestsSection}{'  '}
                <Text style={{ color: T.answerGreen }}>{incoming.length}</Text>
              </Text>
              {incoming.map((row, i) => renderRow(row, i === incoming.length - 1))}
            </>
          )}

          {outgoing.length > 0 && (
            <>
              <Text style={[S.sectionLabel, { color: T.textMuted }]}>
                {c.sentSection}{'  '}
                <Text style={{ color: T.textMuted }}>{outgoing.length}</Text>
              </Text>
              {outgoing.map((row, i) => renderRow(row, i === outgoing.length - 1))}
            </>
          )}

          {active.length > 0 && (
            <>
              <Text style={[S.sectionLabel, { color: T.textMuted }]}>{c.activeSection}</Text>
              {active.map((row, i) => renderRow(row, i === active.length - 1))}
            </>
          )}

          {blocked.length > 0 && (
            <>
              <Text style={[S.sectionLabel, { color: T.textMuted }]}>{c.blockedSection}</Text>
              {blocked.map((row, i) => renderRow(row, i === blocked.length - 1))}
            </>
          )}

          {!hasAny && (
            <View style={S.stateWrap}>
              <Text style={[S.stateTitle, { color: T.textPrimary }]}>{t.noResultsFound}</Text>
              <Text style={[S.stateMsg, { color: T.textMuted }]}>{t.noResultsFor(search.trim())}</Text>
            </View>
          )}

          <View style={{ height: rw(90) }} />
        </ScrollView>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[S.fab, { backgroundColor: T.answerGreen }]}
        onPress={() => navigation.navigate('ShareContact')}
        activeOpacity={0.85}
        accessibilityLabel={sh.shareContactCta}
        accessibilityRole="button"
      >
        <Icon name={ICONS.share} size={18} color="#FFF" />
        <Text style={S.fabText}>{sh.shareContactCta}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerSide:  { width: TOUCH.sm, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600',
    textAlign: 'center', letterSpacing: -0.2,
  },

  searchWrap: {
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm, borderBottomWidth: 1,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md, height: rs(40),
  },
  searchInput: { flex: 1, fontSize: FONT.md, paddingVertical: 0 },

  makeCallCard: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    marginHorizontal: SPACING.xl, marginTop: SPACING.md, marginBottom: SPACING.xs,
    borderRadius: RADIUS.lg, paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    minHeight: TOUCH.lg, elevation: 3,
    shadowColor: '#16A34A', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25, shadowRadius: 6,
  },
  makeCallIconBox: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  makeCallText:  { flex: 1, minWidth: 0 },
  makeCallTitle: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  makeCallSub:   { color: 'rgba(255,255,255,0.8)', fontSize: FONT.xs, marginTop: rs(2) },

  list:     { flex: 1 },
  bodyWrap: { flex: 1 },

  sectionLabel: {
    fontSize: FONT.xs, fontWeight: '700', letterSpacing: 1,
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.lg, paddingBottom: SPACING.xs,
  },
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm,
    gap: SPACING.sm, minHeight: TOUCH.lg,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minWidth: 0 },
  avatar: {
    width: rw(44), height: rw(44), borderRadius: rw(22),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '700', letterSpacing: 0.4 },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: FONT.md, fontWeight: '500' },
  sub:  { fontSize: FONT.sm, marginTop: rs(2) },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, flexShrink: 0 },
  smallBtn: {
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md,
    paddingVertical: rs(6), minHeight: rs(32), alignItems: 'center', justifyContent: 'center',
  },
  smallBtnTextPrimary: { color: '#FFF', fontSize: FONT.xs, fontWeight: '600' },
  smallBtnText: { fontSize: FONT.xs, fontWeight: '600' },
  callBtn: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  skelLines: { flex: 1, gap: SPACING.sm },
  skelLine1: { height: rs(14), borderRadius: RADIUS.sm, width: '55%' },
  skelLine2: { height: rs(11), borderRadius: RADIUS.sm, width: '35%' },

  stateWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: SPACING.xxxl, gap: SPACING.md,
  },
  stateIconBox: {
    width: rw(64), height: rw(64), borderRadius: rw(32),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm,
  },
  stateTitle: { fontSize: FONT.xl, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
  stateMsg:   { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(20) },
  stateBtn: {
    marginTop: SPACING.sm, borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.xxl, paddingVertical: SPACING.md, minHeight: TOUCH.md,
  },
  stateBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },

  fab: {
    position: 'absolute', bottom: SPACING.xxl, right: SPACING.xl,
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    elevation: 6, shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 10,
  },
  fabText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },
});
