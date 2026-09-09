import React, { useEffect, useState, useCallback } from 'react';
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
import { useFabMount, DUR, useSlideUp } from '../utils/animations';
import {
  SkeletonCallRow, SkeletonQuickDial, OfflineState, Icon, ICONS,
} from '../components/ui';

type HomeNav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const AVATAR_COLORS = [
  '#4285F4','#EA4335','#FBBC04','#34A853',
  '#FF6D00','#9C27B0','#00BCD4','#E91E63',
];

const QUICK_DIAL = [
  { key: 'friend',   name: 'Alex',  color: '#4285F4' },
  { key: 'partner',  name: 'Jamie', color: '#34A853' },
  { key: 'mom',      name: 'Mom',   color: '#E91E63' },
  { key: 'dad',      name: 'Dad',   color: '#9C27B0' },
  { key: 'listener', name: 'Riley', color: '#FF6D00' },
];

const MOCK_CALLS = [
  { id: '1', name: 'Aanya Sharma',  initials: 'AS', color: '#4285F4', type: 'incoming', dur: '5:23',  time: '10:32 AM', group: 'Today' },
  { id: '2', name: 'Kabir Singh',   initials: 'KS', color: '#FBBC04', type: 'outgoing', dur: '12:47', time: '9:15 AM',  group: 'Today' },
  { id: '3', name: 'Priya Nair',    initials: 'PN', color: '#00BCD4', type: 'missed',   dur: '',      time: '8:03 AM',  group: 'Today' },
  { id: '4', name: 'Dev Patel',     initials: 'DP', color: '#EA4335', type: 'outgoing', dur: '3:11',  time: '6:45 PM',  group: 'Yesterday' },
  { id: '5', name: 'Meera Joshi',   initials: 'MJ', color: '#34A853', type: 'incoming', dur: '18:02', time: '2:30 PM',  group: 'Yesterday' },
  { id: '6', name: 'Rahul Verma',   initials: 'RV', color: '#9C27B0', type: 'missed',   dur: '',      time: '11:15 AM', group: 'Yesterday' },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}

export default function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const T = useTheme();

  const [calls, setCalls] = useState(MOCK_CALLS);
  const [userName, setUserName] = useState('');
  const [userInitials, setUserInitials] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingCalls, setLoadingCalls] = useState(true);
  const [isOffline, setIsOffline] = useState(false);
  const [error, setError] = useState('');

  const fab = useFabMount(300);

  useEffect(() => {
    fab.play();
    loadUser();
    loadCalls();
  }, []);

  const loadUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.user_metadata?.full_name) {
      const name = user.user_metadata.full_name;
      setUserName(name.split(' ')[0]);
      setUserInitials(
        name.split(' ').filter(Boolean).map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)
      );
    }
  };

  const loadCalls = async () => {
    try {
      setError('');
      setIsOffline(false);
      const history = await getCallHistory();
      if (history && history.length > 0) {
        const mapped = history.map((c: any, i: number) => ({
          id: c.id,
          name: PERSONAS[c.persona as keyof typeof PERSONAS]?.name || c.persona,
          initials: (PERSONAS[c.persona as keyof typeof PERSONAS]?.name || c.persona).charAt(0),
          color: AVATAR_COLORS[i % AVATAR_COLORS.length],
          type: 'outgoing',
          dur: `${Math.floor(c.duration / 60)}:${String(c.duration % 60).padStart(2, '0')}`,
          time: new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          group: 'Today',
        }));
        setCalls(mapped);
      } else {
        setCalls(MOCK_CALLS);
      }
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg.includes('network') || msg.includes('fetch') || msg.includes('connect')) {
        setIsOffline(true);
      } else {
        setError('Could not load call history.');
        setCalls(MOCK_CALLS);
      }
    } finally {
      setLoadingCalls(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadCalls();
    setRefreshing(false);
  }, []);

  const handleRetry = async () => {
    setLoadingCalls(true);
    await loadCalls();
  };

  const filteredCalls = searchQuery
    ? calls.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : calls;

  const groups = Array.from(new Set(filteredCalls.map(c => c.group)));

  const getCallIconName = (type: string) =>
    type === 'outgoing' ? ICONS.callOutgoing :
    type === 'missed'   ? ICONS.callMissed  :
    ICONS.callIncoming;

  const getCallColor = (type: string) =>
    type === 'missed'   ? T.endRed :
    type === 'outgoing' ? T.answerGreen :
    T.textSecondary;

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.navBg}
      />

      {/* ── Compact Header ── */}
      <View style={[S.header, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
        {showSearch ? (
          /* Active search — full width input */
          <View style={[S.searchActive, { backgroundColor: T.surface, borderColor: T.blue }]}>
            <Icon name={ICONS.search} size={15} color={T.blue} />
            <TextInput
              style={[S.searchInput, { color: T.textPrimary }]}
              placeholder="Search calls..."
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
              <Text style={[S.cancelText, { color: T.blue }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Compact single-row header */
          <View style={S.headerRow}>
            {/* Greeting */}
            <View style={S.greetingBlock}>
              <Text style={[S.greetingLabel, { color: T.textMuted }]}>
                {getGreeting()}{userName ? ',' : ''}
              </Text>
              {userName ? (
                <Text style={[S.greetingName, { color: T.textPrimary }]} numberOfLines={1}>
                  {userName}
                </Text>
              ) : null}
            </View>

            {/* Right actions */}
            <View style={S.headerActions}>
              <TouchableOpacity
                style={[S.iconBtn, { backgroundColor: T.surface }]}
                onPress={() => setShowSearch(true)}
                hitSlop={HIT_SLOP}
                accessibilityLabel="Search calls"
                accessibilityRole="button"
              >
                <Icon name={ICONS.search} size={18} color={T.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity
                style={[S.avatarBtn, { backgroundColor: T.answerGreen }]}
                onPress={() => navigation.navigate('Settings')}
                activeOpacity={0.8}
                accessibilityLabel="Open settings"
                accessibilityRole="button"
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
              <Text style={[S.sectionTitle, { color: T.textPrimary }]}>Quick Dial</Text>
              <TouchableOpacity hitSlop={HIT_SLOP}>
                <Text style={[S.sectionLink, { color: T.answerGreen }]}>See all</Text>
              </TouchableOpacity>
            </View>

            {loadingCalls ? (
              <SkeletonQuickDial />
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={S.quickDialRow}
                decelerationRate="fast"
              >
                {QUICK_DIAL.map(contact => (
                  <TouchableOpacity
                    key={contact.key}
                    style={S.qdItem}
                    onPress={() => navigation.navigate('Setup')}
                    activeOpacity={0.75}
                  >
                    <View style={[S.qdAvatar, { backgroundColor: contact.color }]}>
                      <Text style={S.qdInitial}>{contact.name.charAt(0)}</Text>
                      <View style={[S.onlineDot, { borderColor: T.navBg, backgroundColor: T.answerGreen }]} />
                    </View>
                    <Text style={[S.qdName, { color: T.textSecondary }]} numberOfLines={1}>
                      {contact.name}
                    </Text>
                  </TouchableOpacity>
                ))}

                {/* Add button */}
                <TouchableOpacity
                  style={S.qdItem}
                  onPress={() => navigation.navigate('ContactSetup')}
                  activeOpacity={0.75}
                  accessibilityLabel="Add new contact"
                >
                  <View style={[S.qdAddBtn, { backgroundColor: T.surface, borderColor: T.divider }]}>
                    <Icon name={ICONS.add} size={22} color={T.answerGreen} />
                  </View>
                  <Text style={[S.qdName, { color: T.textMuted }]}>Add</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        )}

        {/* ── Divider ── */}
        {!searchQuery && <View style={[S.sectionDivider, { backgroundColor: T.bg }]} />}

        {/* ── Recent Calls ── */}
        <View style={[S.historySection, { backgroundColor: T.navBg }]}>
          {!searchQuery && (
            <View style={S.sectionHeader}>
              <Text style={[S.sectionTitle, { color: T.textPrimary }]}>Recent</Text>
              {error ? (
                <TouchableOpacity onPress={handleRetry} hitSlop={HIT_SLOP}>
                  <Text style={[S.sectionLink, { color: T.endRed }]}>Retry</Text>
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
                {searchQuery ? 'No results found' : 'No calls yet'}
              </Text>
              <Text style={[S.emptySub, { color: T.textMuted }]}>
                {searchQuery
                  ? `No calls matching "${searchQuery}"`
                  : 'Your call history will appear here'}
              </Text>
              {!searchQuery && (
                <TouchableOpacity
                  style={[S.emptyBtn, { backgroundColor: T.answerGreen }]}
                  onPress={() => navigation.navigate('Setup')}
                  activeOpacity={0.85}
                >
                  <Text style={S.emptyBtnText}>Start a call</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            groups.map((group, groupIndex) => (
              <View key={group}>
                <View style={[S.groupHeader, { backgroundColor: T.bg }]}>
                  <Text style={[S.groupLabel, { color: T.textMuted }]}>{group.toUpperCase()}</Text>
                </View>

                {filteredCalls.filter(c => c.group === group).map((item, index, arr) => {
                  const isMissed = item.type === 'missed';
                  const isLast = index === arr.length - 1 && groupIndex === groups.length - 1;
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
                      {/* Avatar */}
                      <View style={[S.callAvatar, { backgroundColor: item.color }]}>
                        <Text style={S.callAvatarText}>{item.initials}</Text>
                      </View>

                      {/* Info */}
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

                      {/* Right */}
                      <View style={S.callRight}>
                        <Text style={[S.callTime, { color: T.textMuted }]}>{item.time}</Text>
                        <TouchableOpacity
                          style={[S.callBtn, { backgroundColor: T.answerGreen + '15' }]}
                          onPress={() => navigation.navigate('Setup')}
                          activeOpacity={0.7}
                          hitSlop={HIT_SLOP}
                          accessibilityLabel={`Call ${item.name}`}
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
      <Animated.View style={[
        S.fab,
        { transform: [{ scale: fab.scale }], opacity: fab.opacity },
      ]}>
        <TouchableOpacity
          style={[S.fabInner, { backgroundColor: T.answerGreen, ...SHADOW.colored(T.answerGreen) }]}
          onPress={() => navigation.navigate('DialPad')}
          activeOpacity={0.85}
          accessibilityLabel="Open dial pad"
          accessibilityRole="button"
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
            accessibilityLabel="Home"
            accessibilityRole="button"
          >
            <Icon name={ICONS.home} size={22} color={T.answerGreen} />
            <Text style={[S.navLabel, { color: T.answerGreen }]}>Home</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={S.navItem}
            onPress={() => navigation.navigate('Contacts')}
            accessibilityLabel="Contacts"
            accessibilityRole="button"
          >
            <Icon name={ICONS.contactsOut} size={22} color={T.navInactive} />
            <Text style={[S.navLabel, { color: T.navInactive }]}>Contacts</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const NAV_H = rs(56);
const FAB_SIZE = rw(52);

const S = StyleSheet.create({
  container: { flex: 1 },

  // ── Header ──────────────────────────────────────────────────────────────────
  header: {
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: TOUCH.md,
  },
  greetingBlock: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: rs(5),
    paddingRight: SPACING.md,
  },
  greetingLabel: {
    fontSize: FONT.sm,
  },
  greetingName: {
    fontSize: FONT.md,
    fontWeight: '600',
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  iconBtn: {
    width: rw(34),
    height: rw(34),
    borderRadius: rw(17),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: rw(34),
    height: rw(34),
    borderRadius: rw(17),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtnText: {
    color: '#FFF',
    fontSize: FONT.xs,
    fontWeight: '700',
  },

  // Active search bar
  searchActive: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md,
    paddingVertical: rs(6),
    gap: SPACING.sm,
    minHeight: TOUCH.sm,
  },
  searchInput: { flex: 1, fontSize: FONT.md, padding: 0 },
  cancelText: { fontSize: FONT.sm, fontWeight: '600' },

  // ── Scroll ──────────────────────────────────────────────────────────────────
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },

  // ── Sections ────────────────────────────────────────────────────────────────
  section: {},
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: FONT.sm,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  sectionLink: { fontSize: FONT.xs, fontWeight: '600' },
  sectionDivider: { height: SPACING.xs },

  // ── Quick Dial ───────────────────────────────────────────────────────────────
  quickDialRow: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.md,
    gap: SPACING.lg,
  },
  qdItem: { alignItems: 'center', gap: rs(5), width: rw(52) },
  qdAvatar: {
    width: rw(46),
    height: rw(46),
    borderRadius: rw(23),
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  qdInitial: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: rs(11),
    height: rs(11),
    borderRadius: rs(6),
    borderWidth: 2,
  },
  qdAddBtn: {
    width: rw(46),
    height: rw(46),
    borderRadius: rw(23),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderStyle: 'dashed',
  },
  qdName: { fontSize: rs(11), fontWeight: '500', textAlign: 'center', width: '100%' },

  // ── History ──────────────────────────────────────────────────────────────────
  historySection: {},
  groupHeader: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
    paddingBottom: rs(4),
  },
  groupLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.6 },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    gap: SPACING.md,
    minHeight: rw(56),
  },
  callAvatar: {
    width: rw(40),
    height: rw(40),
    borderRadius: rw(20),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  callAvatarText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '700' },
  callInfo: { flex: 1, minWidth: 0, gap: rs(2) },
  callName: { fontSize: FONT.sm, fontWeight: '600' },
  callMeta: { flexDirection: 'row', alignItems: 'center', gap: rs(4) },
  callType: { fontSize: rs(12), flexShrink: 1 },
  callRight: { alignItems: 'flex-end', gap: rs(4), flexShrink: 0 },
  callTime: { fontSize: rs(11) },
  callBtn: {
    width: rw(30),
    height: rw(30),
    borderRadius: rw(15),
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Empty ────────────────────────────────────────────────────────────────────
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxxl,
    paddingHorizontal: SPACING.xxxl,
    gap: SPACING.md,
  },
  emptyIconBox: {
    width: rw(60),
    height: rw(60),
    borderRadius: rw(30),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  emptyTitle: { fontSize: FONT.md, fontWeight: '600', letterSpacing: -0.2 },
  emptySub: { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(18) },
  emptyBtn: {
    marginTop: SPACING.xs,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm,
    borderRadius: RADIUS.pill,
  },
  emptyBtnText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },

  // ── FAB ──────────────────────────────────────────────────────────────────────
  fabSpace: { height: FAB_SIZE + NAV_H + SPACING.lg },
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    bottom: NAV_H + SPACING.md,
  },
  fabInner: {
    width: FAB_SIZE,
    height: FAB_SIZE,
    borderRadius: FAB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Bottom Nav ───────────────────────────────────────────────────────────────
  navWrapper: { borderTopWidth: 1 },
  nav: {
    flexDirection: 'row',
    height: NAV_H,
  },
  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: rs(2),
  },
  navLabel: { fontSize: rs(10), fontWeight: '600' },
});