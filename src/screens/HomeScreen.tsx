import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, TextInput, RefreshControl, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { supabase, getCallHistory } from '../services/supabase';
import { useTheme, getAvatarColor } from '../constants/theme';
import { PERSONAS } from '../constants/callConfig';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { SHADOW } from '../constants/design';
import { useFabMount } from '../utils/animations';
import { SkeletonCallRow, SkeletonQuickDial, OfflineState, Icon, ICONS } from '../components/ui';
import { useStrings } from '../localization/LocalizationContext';

type HomeNav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const AVATAR_COLORS = [
  '#4285F4','#EA4335','#FBBC04','#34A853',
  '#FF6D00','#9C27B0','#00BCD4','#E91E63',
];

interface QuickContact {
  id:         string;
  name:       string;
  color:      string;
  mood?:      string;
  situation?: string;
  voice_id?:  string;
}

interface CallRecord {
  id:      string;
  name:    string;
  initials: string;
  color:   string;
  type:    string;
  dur:     string;
  time:    string;
  group:   string;
}

function getGreetingKey(): 'morning' | 'afternoon' | 'evening' | 'night' {
  const h = new Date().getHours();
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  if (h < 21) return 'evening';
  return 'night';
}

export default function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const T = useTheme();
  const t = useStrings();

  const [calls,           setCalls]           = useState<CallRecord[]>([]);
  const [quickDial,       setQuickDial]       = useState<QuickContact[]>([]);
  const [userName,        setUserName]        = useState('');
  const [userInitials,    setUserInitials]    = useState('');
  const [searchQuery,     setSearchQuery]     = useState('');
  const [showSearch,      setShowSearch]      = useState(false);
  const [refreshing,      setRefreshing]      = useState(false);
  const [loadingCalls,    setLoadingCalls]    = useState(true);
  const [loadingContacts, setLoadingContacts] = useState(true);
  const [isOffline,       setIsOffline]       = useState(false);
  const [error,           setError]           = useState('');

  const fab          = useFabMount(300);
  const greetingKey  = useMemo(() => getGreetingKey(), []);

  useEffect(() => {
    fab.play();
    loadUser();
  }, []);

  useEffect(() => {
    loadCalls();
    loadQuickDial();
    const unsub = navigation.addListener('focus', () => {
      loadCalls();
      loadQuickDial();
    });
    return unsub;
  }, [navigation]);

  const loadUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.user_metadata?.full_name) {
        const name = user.user_metadata.full_name;
        setUserName(name.split(' ')[0]);
        setUserInitials(
          name.split(' ').filter(Boolean)
            .map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)
        );
      }
    } catch { /* non-fatal */ }
  };

  const loadQuickDial = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('contacts')
        .select('id, name, mood, situation, voice_id')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(5);
      if (error) throw error;
      setQuickDial(
        (data ?? []).map((c: any) => ({
          id:        c.id,
          name:      c.name,
          color:     getAvatarColor(c.name),
          mood:      c.mood,
          situation: c.situation,
          voice_id:  c.voice_id,
        }))
      );
    } catch {
      setQuickDial([]);
    } finally {
      setLoadingContacts(false);
    }
  };

  const loadCalls = async () => {
    try {
      setError('');
      setIsOffline(false);
      const history = await getCallHistory();
      if (history && history.length > 0) {
        const mapped: CallRecord[] = history.map((c: any, i: number) => {
          const contactName = c.contact_name ||
            PERSONAS[c.persona as keyof typeof PERSONAS]?.name || c.persona || 'Unknown';
          const initials = contactName.split(' ').filter(Boolean)
            .map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) || '?';
          const callDate  = new Date(c.created_at);
          const today     = new Date();
          const yesterday = new Date(today);
          yesterday.setDate(yesterday.getDate() - 1);
          const isToday     = callDate.toDateString() === today.toDateString();
          const isYesterday = callDate.toDateString() === yesterday.toDateString();
          const group = isToday     ? 'Today'     :
                        isYesterday ? 'Yesterday' :
                        callDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
          const dur = c.duration > 0
            ? `${Math.floor(c.duration / 60)}:${String(c.duration % 60).padStart(2, '0')}`
            : '';
          return {
            id:      c.id,
            name:    contactName,
            initials,
            color:   AVATAR_COLORS[i % AVATAR_COLORS.length],
            type:    c.status === 'missed' || c.status === 'cancelled' ? 'missed' : 'outgoing',
            dur,
            time:  callDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            group,
          };
        });
        setCalls(mapped);
      } else {
        setCalls([]);
      }
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg.includes('network') || msg.includes('fetch') || msg.includes('connect')) {
        setIsOffline(true);
      } else {
        setError(t.couldNotLoadHistory);
        setCalls([]);
      }
    } finally {
      setLoadingCalls(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadCalls(), loadQuickDial()]);
    setRefreshing(false);
  }, []);

  const handleRetry = useCallback(async () => {
    setLoadingCalls(true);
    await loadCalls();
  }, []);

  const handleQuickCall = useCallback((contact: QuickContact) => {
    navigation.navigate('Dialing', {
      personaKey:  'friend',
      situation: {
        id:    'custom',
        label: contact.situation || 'Just wanted to hear your voice',
        emoji: '📞',
      },
      moodKey:     (contact.mood?.toLowerCase() || 'calm') as any,
      callType:    'listen',
      contactId:   contact.id,
      voiceId:     contact.voice_id || undefined,
      contactName: contact.name,
    });
  }, [navigation]);

  const filteredCalls = searchQuery
    ? calls.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : calls;

  const groups = Array.from(new Set(filteredCalls.map(c => c.group)));

  const getCallIconName = (type: string) =>
    type === 'outgoing' ? ICONS.callOutgoing :
    type === 'missed'   ? ICONS.callMissed   : ICONS.callIncoming;

  const getCallColor = (type: string) =>
    type === 'missed'   ? T.endRed :
    type === 'outgoing' ? T.answerGreen : T.textSecondary;

  const isLoadingAll = loadingCalls || loadingContacts;

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.navBg}
      />

      {/* ── Header ── */}
      <View style={[S.header, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
        {showSearch ? (
          <View style={[S.searchActive, { backgroundColor: T.surface, borderColor: T.blue }]}>
            <Icon name={ICONS.search} size={15} color={T.blue} />
            <TextInput
              style={[S.searchInput, { color: T.textPrimary }]}
              placeholder={t.searchCalls}
              placeholderTextColor={T.textMuted}
              value={searchQuery}
              onChangeText={setSearchQuery}
              autoFocus
              returnKeyType="search"
            />
            <TouchableOpacity
              onPress={() => { setShowSearch(false); setSearchQuery(''); }}
              hitSlop={HIT_SLOP}
            >
              <Text style={[S.cancelText, { color: T.blue }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={S.headerRow}>
            <View style={S.greetingBlock}>
              <Text style={[S.greetingLabel, { color: T.textMuted }]}>
                {t[greetingKey]}{userName ? ',' : ''}
              </Text>
              {userName ? (
                <Text style={[S.greetingName, { color: T.textPrimary }]} numberOfLines={1}>
                  {userName}
                </Text>
              ) : null}
            </View>
            <View style={S.headerActions}>
              <TouchableOpacity
                style={[S.iconBtn, { backgroundColor: T.surface }]}
                onPress={() => setShowSearch(true)}
                hitSlop={HIT_SLOP}
                accessibilityLabel={t.searchCalls}
              >
                <Icon name={ICONS.search} size={18} color={T.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity
                style={[S.avatarBtn, { backgroundColor: T.answerGreen }]}
                onPress={() => navigation.navigate('Settings')}
                activeOpacity={0.8}
                accessibilityLabel={t.settings}
              >
                <Text style={S.avatarBtnText}>{userInitials || '?'}</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>

      <ScrollView
        style={S.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={T.answerGreen}
            colors={[T.answerGreen]}
          />
        }
      >
        {/* ── Quick Dial ── */}
        {!searchQuery && (
          <View style={S.section}>
            <View style={S.sectionHeader}>
              <Text style={[S.sectionTitle, { color: T.textPrimary }]}>{t.quickDial}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Contacts')} hitSlop={HIT_SLOP}>
                <Text style={[S.sectionLink, { color: T.answerGreen }]}>{t.seeAll}</Text>
              </TouchableOpacity>
            </View>

            {isLoadingAll ? (
              <SkeletonQuickDial />
            ) : quickDial.length === 0 ? (
              <TouchableOpacity
                style={[S.addContactPrompt, { backgroundColor: T.surface, borderColor: T.divider, marginHorizontal: SPACING.xl }]}
                onPress={() => navigation.navigate('ContactSetup')}
                activeOpacity={0.8}
              >
                <Icon name={ICONS.add} size={20} color={T.answerGreen} />
                <Text style={[S.addContactText, { color: T.answerGreen }]}>
                  {t.addContactsForQuickDial}
                </Text>
              </TouchableOpacity>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={S.quickDialRow}
                decelerationRate="fast"
              >
                {quickDial.map(contact => (
                  <TouchableOpacity
                    key={contact.id}
                    style={S.qdItem}
                    onPress={() => handleQuickCall(contact)}
                    activeOpacity={0.75}
                    accessibilityLabel={`Call ${contact.name}`}
                  >
                    <View style={[S.qdAvatar, { backgroundColor: contact.color }]}>
                      <Text style={S.qdInitial}>{contact.name.charAt(0).toUpperCase()}</Text>
                      <View style={[S.onlineDot, { borderColor: T.navBg, backgroundColor: T.answerGreen }]} />
                    </View>
                    <Text style={[S.qdName, { color: T.textSecondary }]} numberOfLines={1}>
                      {contact.name}
                    </Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  style={S.qdItem}
                  onPress={() => navigation.navigate('ContactSetup')}
                  activeOpacity={0.75}
                  accessibilityLabel={t.addContact}
                >
                  <View style={[S.qdAddBtn, { backgroundColor: T.surface, borderColor: T.divider }]}>
                    <Icon name={ICONS.add} size={22} color={T.answerGreen} />
                  </View>
                  <Text style={[S.qdName, { color: T.textMuted }]}>{t.add}</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        )}

        {!searchQuery && <View style={[S.sectionDivider, { backgroundColor: T.bg }]} />}

        {/* ── Recent Calls ── */}
        <View style={[S.historySection, { backgroundColor: T.navBg }]}>
          {!searchQuery && (
            <View style={S.sectionHeader}>
              <Text style={[S.sectionTitle, { color: T.textPrimary }]}>{t.recent}</Text>
              {error ? (
                <TouchableOpacity onPress={handleRetry} hitSlop={HIT_SLOP}>
                  <Text style={[S.sectionLink, { color: T.endRed }]}>{t.retry}</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}

          {isOffline ? (
            <OfflineState onRetry={handleRetry} />
          ) : loadingCalls ? (
            <>{[1,2,3,4].map(i => <SkeletonCallRow key={i} />)}</>
          ) : filteredCalls.length === 0 ? (
            <View style={S.emptyState}>
              <View style={[S.emptyIconBox, { backgroundColor: T.surface }]}>
                <Icon name={ICONS.call} size={28} color={T.textMuted} />
              </View>
              <Text style={[S.emptyTitle, { color: T.textPrimary }]}>
                {searchQuery ? t.noResultsFound : t.noCallsYet}
              </Text>
              <Text style={[S.emptySub, { color: T.textMuted }]}>
                {searchQuery ? t.noCallsMatching(searchQuery) : t.callHistoryWillAppear}
              </Text>
              {!searchQuery && (
                <TouchableOpacity
                  style={[S.emptyBtn, { backgroundColor: T.answerGreen }]}
                  onPress={() => navigation.navigate('Setup')}
                  activeOpacity={0.85}
                >
                  <Text style={S.emptyBtnText}>{t.startACall}</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            groups.map((group, gi) => (
              <View key={group}>
                <View style={[S.groupHeader, { backgroundColor: T.bg }]}>
                  <Text style={[S.groupLabel, { color: T.textMuted }]}>{group.toUpperCase()}</Text>
                </View>
                {filteredCalls.filter(c => c.group === group).map((item, index, arr) => {
                  const isMissed = item.type === 'missed';
                  const isLast   = index === arr.length - 1 && gi === groups.length - 1;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        S.callRow,
                        !isLast && { borderBottomWidth: 1, borderBottomColor: T.divider },
                      ]}
                      onPress={() => navigation.navigate('Setup')}
                      activeOpacity={0.7}
                    >
                      <View style={[S.callAvatar, { backgroundColor: item.color }]}>
                        <Text style={S.callAvatarText}>{item.initials}</Text>
                      </View>
                      <View style={S.callInfo}>
                        <Text
                          style={[S.callName, { color: isMissed ? T.endRed : T.textPrimary }]}
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <View style={S.callMeta}>
                          <Icon
                            name={getCallIconName(item.type)}
                            size={12}
                            color={getCallColor(item.type)}
                          />
                          <Text
                            style={[S.callType, { color: isMissed ? T.endRed : T.textMuted }]}
                            numberOfLines={1}
                          >
                            {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                            {item.dur ? ` · ${item.dur}` : ''}
                          </Text>
                        </View>
                      </View>
                      <View style={S.callRight}>
                        <Text style={[S.callTime, { color: T.textMuted }]}>{item.time}</Text>
                        <TouchableOpacity
                          style={[S.callBtn, { backgroundColor: T.answerGreen + '15' }]}
                          onPress={() => navigation.navigate('Setup')}
                          activeOpacity={0.7}
                          hitSlop={HIT_SLOP}
                          accessibilityLabel={`${t.call} ${item.name}`}
                        >
                          <Icon name={ICONS.call} size={13} color={T.answerGreen} />
                        </TouchableOpacity>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            ))
          )}
        </View>

        <View style={S.fabSpace} />
      </ScrollView>

      {/* ── FAB ── */}
      <Animated.View style={[S.fab, { transform: [{ scale: fab.scale }], opacity: fab.opacity }]}>
        <TouchableOpacity
          style={[S.fabInner, { backgroundColor: T.answerGreen, ...SHADOW.colored(T.answerGreen) }]}
          onPress={() => navigation.navigate('DialPad')}
          activeOpacity={0.85}
          accessibilityLabel={t.call}
        >
          <Icon name={ICONS.add} size={26} color="#FFF" />
        </TouchableOpacity>
      </Animated.View>

      {/* ── Bottom Nav ── */}
      <SafeAreaView
        edges={['bottom']}
        style={[S.navWrapper, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
      >
        <View style={S.nav}>
          <TouchableOpacity
            style={S.navItem}
            accessibilityLabel={t.home}
            accessibilityRole="button"
          >
            <Icon name={ICONS.home} size={22} color={T.answerGreen} />
            <Text style={[S.navLabel, { color: T.answerGreen }]}>{t.home}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={S.navItem}
            onPress={() => navigation.navigate('Contacts')}
            accessibilityLabel={t.contacts}
            accessibilityRole="button"
          >
            <Icon name={ICONS.contactsOut} size={22} color={T.navInactive} />
            <Text style={[S.navLabel, { color: T.navInactive }]}>{t.contacts}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const NAV_H   = rs(56);
const FAB_SIZE = rw(52);

const S = StyleSheet.create({
  container: { flex: 1 },

  // Header
  header: { paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm, borderBottomWidth: 1 },
  headerRow: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', minHeight: TOUCH.md,
  },
  greetingBlock: {
    flex: 1, flexDirection: 'row', alignItems: 'baseline',
    gap: rs(5), paddingRight: SPACING.md,
  },
  greetingLabel: { fontSize: FONT.sm },
  greetingName:  { fontSize: FONT.md, fontWeight: '600', flexShrink: 1 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  iconBtn:  { width: rw(34), height: rw(34), borderRadius: rw(17), alignItems: 'center', justifyContent: 'center' },
  avatarBtn: { width: rw(34), height: rw(34), borderRadius: rw(17), alignItems: 'center', justifyContent: 'center' },
  avatarBtnText: { color: '#FFF', fontSize: FONT.xs, fontWeight: '700' },

  // Search
  searchActive: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: RADIUS.md, borderWidth: 1.5,
    paddingHorizontal: SPACING.md, paddingVertical: rs(6),
    gap: SPACING.sm, minHeight: TOUCH.sm,
  },
  searchInput: { flex: 1, fontSize: FONT.md, padding: 0 },
  cancelText:  { fontSize: FONT.sm, fontWeight: '600' },

  // Scroll
  scroll:        { flex: 1 },
  scrollContent: { flexGrow: 1 },

  // Quick Dial section
  section:      {},
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, paddingBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: FONT.sm, fontWeight: '700', letterSpacing: 0.1 },
  sectionLink:  { fontSize: FONT.xs, fontWeight: '600' },
  sectionDivider: { height: SPACING.xs },

  addContactPrompt: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, padding: SPACING.lg, borderRadius: RADIUS.lg,
    borderWidth: 1.5, borderStyle: 'dashed', marginBottom: SPACING.md, minHeight: TOUCH.lg,
  },
  addContactText: { fontSize: FONT.sm, fontWeight: '500' },

  quickDialRow: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.md, gap: SPACING.lg },
  qdItem:  { alignItems: 'center', gap: rs(5), width: rw(52) },
  qdAvatar: {
    width: rw(46), height: rw(46), borderRadius: rw(23),
    alignItems: 'center', justifyContent: 'center', position: 'relative',
  },
  qdInitial: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  onlineDot: {
    position: 'absolute', bottom: 0, right: 0,
    width: rs(11), height: rs(11), borderRadius: rs(6), borderWidth: 2,
  },
  qdAddBtn: {
    width: rw(46), height: rw(46), borderRadius: rw(23),
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed',
  },
  qdName: { fontSize: rs(11), fontWeight: '500', textAlign: 'center', width: '100%' },

  // ── KEY FIX: historySection needs flex: 1 so empty state fills remaining height ──
  historySection: { flex: 1 },

  groupHeader: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.sm, paddingBottom: rs(4) },
  groupLabel:  { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.6 },

  callRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm,
    gap: SPACING.md, minHeight: rw(56),
  },
  callAvatar: {
    width: rw(40), height: rw(40), borderRadius: rw(20),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  callAvatarText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '700' },
  callInfo:  { flex: 1, minWidth: 0, gap: rs(2) },
  callName:  { fontSize: FONT.sm, fontWeight: '600' },
  callMeta:  { flexDirection: 'row', alignItems: 'center', gap: rs(4) },
  callType:  { fontSize: rs(12), flexShrink: 1 },
  callRight: { alignItems: 'flex-end', gap: rs(4), flexShrink: 0 },
  callTime:  { fontSize: rs(11) },
  callBtn:   { width: rw(30), height: rw(30), borderRadius: rw(15), alignItems: 'center', justifyContent: 'center' },

  // ── KEY FIX: emptyState must flex + center so it fills historySection ──
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl,
    paddingHorizontal: SPACING.xxxl,
    gap: SPACING.md,
  },
  emptyIconBox: {
    width: rw(60), height: rw(60), borderRadius: rw(30),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.xs,
  },
  emptyTitle: { fontSize: FONT.md, fontWeight: '600', letterSpacing: -0.2, textAlign: 'center' },
  emptySub:   { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(18) },
  emptyBtn: {
    marginTop: SPACING.xs, paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm, borderRadius: RADIUS.pill,
  },
  emptyBtnText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },

  // FAB + Nav
  fabSpace: { height: FAB_SIZE + NAV_H + SPACING.lg },
  fab:      { position: 'absolute', right: SPACING.xl, bottom: NAV_H + SPACING.md },
  fabInner: {
    width: FAB_SIZE, height: FAB_SIZE, borderRadius: FAB_SIZE / 2,
    alignItems: 'center', justifyContent: 'center',
  },
  navWrapper: { borderTopWidth: 1 },
  nav:        { flexDirection: 'row', height: NAV_H },
  navItem:    { flex: 1, alignItems: 'center', justifyContent: 'center', gap: rs(2) },
  navLabel:   { fontSize: rs(10), fontWeight: '600' },
});