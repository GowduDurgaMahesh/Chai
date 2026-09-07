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
import { useFabMount, useSlideUp, DUR } from '../utils/animations';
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
  if (h < 5)  return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Good night';
}

function getGreetingEmoji(): string {
  const h = new Date().getHours();
  if (h < 5)  return '🌙';
  if (h < 12) return '☀️';
  if (h < 17) return '🌤️';
  if (h < 21) return '🌆';
  return '🌙';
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

  const fab = useFabMount(400);
  const headerAnim = useSlideUp(16, DUR.normal);

  useEffect(() => {
    fab.play();
    headerAnim.play();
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
    type === 'missed'   ? ICONS.callMissed :
    ICONS.callIncoming;

  const getCallColor = (type: string) =>
    type === 'missed' ? T.endRed :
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

      {/* ── Header ── */}
      <Animated.View style={[
        S.header,
        { backgroundColor: T.navBg, borderBottomColor: T.divider },
        { opacity: headerAnim.opacity, transform: [{ translateY: headerAnim.translateY }] },
      ]}>
        <View style={S.headerTop}>
          <View style={S.greetingBlock}>
            <Text style={S.greetingEmoji}>{getGreetingEmoji()}</Text>
            <View>
              <Text style={[S.greetingLine, { color: T.textMuted }]}>{getGreeting()}</Text>
              <Text style={[S.greetingName, { color: T.textPrimary }]} numberOfLines={1}>
                {userName || 'Welcome back'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[S.userAvatar, { backgroundColor: T.answerGreen }]}
            onPress={() => navigation.navigate('Settings')}
            activeOpacity={0.8}
            accessibilityLabel="Open settings"
            accessibilityRole="button"
          >
            <Text style={S.userAvatarText}>{userInitials || '?'}</Text>
          </TouchableOpacity>
        </View>

        {showSearch ? (
          <View style={[S.searchActive, { backgroundColor: T.surface, borderColor: T.blue }]}>
            <Icon name={ICONS.search} size={16} color={T.blue} />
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
              <Text style={[S.cancelBtn, { color: T.blue }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[S.capsule, { backgroundColor: T.searchBg, borderColor: T.divider }]}>
            <TouchableOpacity
              onPress={() => setShowSearch(true)}
              style={S.capsuleLeft}
              hitSlop={HIT_SLOP}
              accessibilityLabel="Search"
            >
              <Icon name={ICONS.search} size={16} color={T.textMuted} />
            </TouchableOpacity>
            <Text style={[S.capsuleLabel, { color: T.textSecondary }]}>Chai</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Settings')}
              style={S.capsuleRight}
              hitSlop={HIT_SLOP}
              accessibilityLabel="Menu"
            >
              <Icon name={ICONS.menu} size={20} color={T.textSecondary} />
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>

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
                    <View style={[S.qdAvatar, { backgroundColor: contact.color, ...SHADOW.md, shadowColor: contact.color }]}>
                      <Text style={[S.qdInitial, { color: '#FFF' }]}>
                        {contact.name.charAt(0)}
                      </Text>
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
                  accessibilityLabel="Add new contact"
                >
                  <View style={[S.qdAddBtn, { backgroundColor: T.surface, borderColor: T.divider }]}>
                    <Icon name={ICONS.add} size={24} color={T.answerGreen} />
                  </View>
                  <Text style={[S.qdName, { color: T.textMuted }]}>Add</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        )}

        {!searchQuery && <View style={[S.divider, { backgroundColor: T.bg }]} />}

        {/* ── Call History ── */}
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
            <>{[1,2,3,4,5].map(i => <SkeletonCallRow key={i} />)}</>
          ) : filteredCalls.length === 0 ? (
            <View style={S.emptyState}>
              <View style={[S.emptyIconBox, { backgroundColor: T.surface }]}>
                <Icon name={ICONS.call} size={32} color={T.textMuted} />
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
                      style={[S.callRow, !isLast && { borderBottomWidth: 1, borderBottomColor: T.divider }]}
                      onPress={() => navigation.navigate('Setup')}
                      activeOpacity={0.7}
                    >
                      <View style={[S.callAvatar, { backgroundColor: item.color }]}>
                        <Text style={S.callAvatarText}>{item.initials}</Text>
                      </View>
                      <View style={S.callInfo}>
                        <Text style={[S.callName, { color: isMissed ? T.endRed : T.textPrimary }]} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <View style={S.callMeta}>
                          <Icon
                            name={getCallIconName(item.type)}
                            size={13}
                            color={getCallColor(item.type)}
                          />
                          <Text style={[S.callType, { color: isMissed ? T.endRed : T.textMuted }]} numberOfLines={1}>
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
                          accessibilityLabel={`Call ${item.name}`}
                        >
                          <Icon name={ICONS.call} size={14} color={T.answerGreen} />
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
          accessibilityLabel="Open dial pad"
          accessibilityRole="button"
        >
          <Icon name={ICONS.add} size={28} color="#FFF" />
        </TouchableOpacity>
      </Animated.View>

      {/* ── Bottom Nav ── */}
      <SafeAreaView edges={['bottom']} style={[S.navWrapper, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
        <View style={S.nav}>
          <TouchableOpacity style={S.navItem} accessibilityLabel="Home" accessibilityRole="button">
            <View style={[S.navPill, { backgroundColor: T.answerGreen + '18' }]}>
              <Icon name={ICONS.home} size={22} color={T.answerGreen} />
            </View>
            <Text style={[S.navLabel, { color: T.answerGreen }]}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={S.navItem}
            onPress={() => navigation.navigate('Contacts')}
            accessibilityLabel="Contacts"
            accessibilityRole="button"
          >
            <View style={S.navPill}>
              <Icon name={ICONS.contacts} size={22} color={T.navInactive} />
            </View>
            <Text style={[S.navLabel, { color: T.navInactive }]}>Contacts</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, paddingBottom: SPACING.md, borderBottomWidth: 1, gap: SPACING.md },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  greetingBlock: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, flex: 1 },
  greetingEmoji: { fontSize: rw(22) },
  greetingLine: { fontSize: FONT.sm },
  greetingName: { fontSize: FONT.xl, fontWeight: '700', letterSpacing: -0.4 },
  userAvatar: { width: rw(40), height: rw(40), borderRadius: rw(20), alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  userAvatarText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '700' },
  capsule: { flexDirection: 'row', alignItems: 'center', borderRadius: RADIUS.pill, borderWidth: 1, paddingVertical: rs(10), paddingHorizontal: SPACING.lg, gap: SPACING.sm, minHeight: TOUCH.sm },
  capsuleLeft: { padding: rs(2) },
  capsuleLabel: { flex: 1, fontSize: FONT.md, fontWeight: '500', textAlign: 'center' },
  capsuleRight: { paddingLeft: SPACING.xs, alignItems: 'center', justifyContent: 'center' },
  searchActive: { flexDirection: 'row', alignItems: 'center', borderRadius: RADIUS.md, borderWidth: 2, paddingHorizontal: SPACING.md, paddingVertical: rs(8), gap: SPACING.sm, minHeight: TOUCH.sm },
  searchInput: { flex: 1, fontSize: FONT.md, padding: 0 },
  cancelBtn: { fontSize: FONT.sm, fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  section: { paddingBottom: SPACING.sm },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: SPACING.xl, paddingTop: SPACING.lg, paddingBottom: SPACING.md },
  sectionTitle: { fontSize: FONT.md, fontWeight: '700', letterSpacing: -0.2 },
  sectionLink: { fontSize: FONT.sm, fontWeight: '600' },
  divider: { height: SPACING.sm },
  quickDialRow: { paddingHorizontal: SPACING.xl, paddingBottom: SPACING.md, gap: SPACING.xl },
  qdItem: { alignItems: 'center', gap: rs(7), width: rw(58) },
  qdAvatar: { width: rw(54), height: rw(54), borderRadius: rw(27), alignItems: 'center', justifyContent: 'center', position: 'relative' },
  qdInitial: { fontSize: FONT.xl, fontWeight: '600' },
  onlineDot: { position: 'absolute', bottom: 1, right: 1, width: rs(13), height: rs(13), borderRadius: rs(7), borderWidth: 2 },
  qdAddBtn: { width: rw(54), height: rw(54), borderRadius: rw(27), alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed' },
  qdName: { fontSize: FONT.xs, fontWeight: '500', textAlign: 'center', width: '100%' },
  historySection: {},
  groupHeader: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, paddingBottom: rs(6) },
  groupLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.8 },
  callRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, gap: SPACING.md, minHeight: TOUCH.lg },
  callAvatar: { width: rw(46), height: rw(46), borderRadius: rw(23), alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  callAvatarText: { color: '#FFF', fontSize: FONT.md, fontWeight: '700', letterSpacing: 0.4 },
  callInfo: { flex: 1, minWidth: 0, gap: rs(3) },
  callName: { fontSize: FONT.md, fontWeight: '600' },
  callMeta: { flexDirection: 'row', alignItems: 'center', gap: rs(4) },
  callType: { fontSize: FONT.sm, flexShrink: 1 },
  callRight: { alignItems: 'flex-end', gap: rs(6), flexShrink: 0 },
  callTime: { fontSize: FONT.xs },
  callBtn: { width: rw(34), height: rw(34), borderRadius: rw(17), alignItems: 'center', justifyContent: 'center' },
  emptyState: { alignItems: 'center', paddingVertical: SPACING.xxxl * 2, paddingHorizontal: SPACING.xxxl, gap: SPACING.md },
  emptyIconBox: { width: rw(72), height: rw(72), borderRadius: rw(36), alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
  emptyTitle: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.2 },
  emptySub: { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(20) },
  emptyBtn: { marginTop: SPACING.sm, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderRadius: RADIUS.pill },
  emptyBtnText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },
  fabSpace: { height: rw(90) },
  fab: { position: 'absolute', right: SPACING.xl, bottom: rw(74) },
  fabInner: { width: rw(56), height: rw(56), borderRadius: rw(28), alignItems: 'center', justifyContent: 'center' },
  navWrapper: { borderTopWidth: 1 },
  nav: { flexDirection: 'row', paddingTop: SPACING.sm, paddingBottom: rs(4) },
  navItem: { flex: 1, alignItems: 'center', gap: rs(3) },
  navPill: { paddingHorizontal: SPACING.lg, paddingVertical: rs(5), borderRadius: RADIUS.pill, alignItems: 'center', justifyContent: 'center' },
  navLabel: { fontSize: FONT.xs, fontWeight: '600' },
});