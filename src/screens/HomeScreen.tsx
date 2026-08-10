import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { supabase, getCallHistory } from '../services/supabase';
import { useTheme, getAvatarColor } from '../constants/theme';
import { PERSONAS } from '../constants/callConfig';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

type HomeNav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const AVATAR_COLORS = ['#4285F4','#EA4335','#FBBC04','#34A853','#FF6D00','#9C27B0','#00BCD4','#E91E63'];

const FAVORITES = [
  { key: 'friend',   name: 'Alex',  color: AVATAR_COLORS[0] },
  { key: 'partner',  name: 'Jamie', color: AVATAR_COLORS[3] },
  { key: 'mom',      name: 'Mom',   color: AVATAR_COLORS[1] },
  { key: 'dad',      name: 'Dad',   color: AVATAR_COLORS[5] },
  { key: 'listener', name: 'Riley', color: AVATAR_COLORS[4] },
];

const MOCK_CALLS = [
  { id: '1', name: 'Aanya Sharma',  initials: 'AS', color: AVATAR_COLORS[0], type: 'incoming', dur: '5:23',  time: '10:32 AM', group: 'Today' },
  { id: '2', name: 'Kabir Singh',   initials: 'KS', color: AVATAR_COLORS[2], type: 'outgoing', dur: '12:47', time: '9:15 AM',  group: 'Today' },
  { id: '3', name: 'Priya Nair',    initials: 'PN', color: AVATAR_COLORS[4], type: 'missed',   dur: '',      time: '8:03 AM',  group: 'Today' },
  { id: '4', name: 'Dev Patel',     initials: 'DP', color: AVATAR_COLORS[1], type: 'outgoing', dur: '3:11',  time: '6:45 PM',  group: 'Yesterday' },
  { id: '5', name: 'Meera Joshi',   initials: 'MJ', color: AVATAR_COLORS[3], type: 'incoming', dur: '18:02', time: '2:30 PM',  group: 'Yesterday' },
  { id: '6', name: 'Rahul Verma',   initials: 'RV', color: AVATAR_COLORS[5], type: 'missed',   dur: '',      time: '11:15 AM', group: 'Yesterday' },
];

export default function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const T = useTheme();
  const [calls, setCalls] = useState(MOCK_CALLS);
  const [userName, setUserName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => { loadUser(); loadCalls(); }, []);

  const loadUser = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.user_metadata?.full_name) {
      setUserName(user.user_metadata.full_name.split(' ')[0]);
    }
  };

  const loadCalls = async () => {
    try {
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
      }
    } catch { setCalls(MOCK_CALLS); }
  };

  const filteredCalls = searchQuery
    ? calls.filter(c => c.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : calls;

  const groups = Array.from(new Set(filteredCalls.map(c => c.group)));
  const callTypeIcon = (type: string) => type === 'outgoing' ? '↗' : '↙';
  const callTypeColor = (type: string) =>
    type === 'missed' ? T.endRed : type === 'outgoing' ? T.answerGreen : T.textSecondary;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle="dark-content" backgroundColor={T.navBg} />

      {/* App Bar */}
      <View style={[styles.appBar, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
        <View style={styles.greetingRow}>
          <View style={styles.greetingText}>
            <Text style={[styles.greetingSub, { color: T.textMuted }]} numberOfLines={1}>
              {greeting}
            </Text>
            <Text style={[styles.greetingName, { color: T.textPrimary }]} numberOfLines={1}>
              {userName || 'Welcome'}
            </Text>
          </View>
        </View>

        {/* Capsule Search / Search Input */}
        {showSearch ? (
          <View style={[styles.searchActiveBar, { backgroundColor: T.surface, borderColor: T.divider }]}>
            <Text style={[styles.searchBarIcon, { color: T.textMuted }]}>🔍</Text>
            <TextInput
              style={[styles.searchInput, { color: T.textPrimary }]}
              placeholder="Search contacts..."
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
              <Text style={[styles.cancelSearch, { color: T.blue }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={[styles.capsuleSearch, { backgroundColor: T.searchBg, borderColor: T.divider }]}>
            <TouchableOpacity
              onPress={() => setShowSearch(true)}
              style={styles.searchIconBtn}
              hitSlop={HIT_SLOP}
            >
              <Text style={[styles.searchBarIcon, { color: T.textMuted }]}>🔍</Text>
            </TouchableOpacity>
            <Text style={[styles.capsuleTitle, { color: T.textSecondary }]}>Chai</Text>
            <TouchableOpacity
              onPress={() => navigation.navigate('Settings')}
              style={styles.hamburgerBtn}
              hitSlop={HIT_SLOP}
            >
              <View style={[styles.hamburgerLine, { backgroundColor: T.textSecondary }]} />
              <View style={[styles.hamburgerLine, { backgroundColor: T.textSecondary, width: rs(14) }]} />
              <View style={[styles.hamburgerLine, { backgroundColor: T.textSecondary }]} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Quick Dial — only show when not searching */}
        {!searchQuery && (
          <View style={[styles.section, { backgroundColor: T.navBg }]}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: T.textPrimary }]}>Quick Dial</Text>
              <TouchableOpacity hitSlop={HIT_SLOP}>
                <Text style={[styles.seeAll, { color: T.textSecondary }]}>See all</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.favRow}
              decelerationRate="fast"
            >
              {FAVORITES.map(fav => (
                <TouchableOpacity
                  key={fav.key}
                  style={styles.favItem}
                  onPress={() => navigation.navigate('Setup')}
                  activeOpacity={0.7}
                >
                  <View style={styles.favAvatarWrapper}>
                    <View style={[styles.favAvatar, { backgroundColor: fav.color }]}>
                      <Text style={styles.favAvatarText}>{fav.name.charAt(0)}</Text>
                    </View>
                    <View style={[styles.onlineDot, { borderColor: T.navBg, backgroundColor: T.answerGreen }]} />
                  </View>
                  <Text style={[styles.favName, { color: T.textSecondary }]} numberOfLines={1}>
                    {fav.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={[styles.sectionDivider, { backgroundColor: T.bg }]} />

        {/* Call History */}
        <View style={[styles.section, { backgroundColor: T.navBg }]}>
          {filteredCalls.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📞</Text>
              <Text style={[styles.emptyTitle, { color: T.textPrimary }]}>No calls found</Text>
              <Text style={[styles.emptySubtitle, { color: T.textMuted }]}>
                {searchQuery ? `No results for "${searchQuery}"` : 'Your call history will appear here'}
              </Text>
            </View>
          ) : (
            groups.map(group => (
              <View key={group}>
                <View style={[styles.groupHeader, { backgroundColor: T.bg }]}>
                  <Text style={[styles.groupLabel, { color: T.textMuted }]}>
                    {group.toUpperCase()}
                  </Text>
                </View>
                {filteredCalls.filter(c => c.group === group).map((item, index, arr) => (
                  <TouchableOpacity
                    key={item.id}
                    style={[
                      styles.callRow,
                      { borderBottomColor: T.divider },
                      index === arr.length - 1 && { borderBottomWidth: 0 },
                    ]}
                    onPress={() => navigation.navigate('Setup')}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.callAvatar, { backgroundColor: item.color }]}>
                      <Text style={styles.callAvatarText}>{item.initials}</Text>
                    </View>
                    <View style={styles.callInfo}>
                      <Text
                        style={[styles.callName, { color: item.type === 'missed' ? T.endRed : T.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.name}
                      </Text>
                      <View style={styles.callSubRow}>
                        <Text style={{ color: callTypeColor(item.type), fontSize: FONT.sm }}>
                          {callTypeIcon(item.type)}{' '}
                        </Text>
                        <Text
                          style={[styles.callSub, { color: item.type === 'missed' ? T.endRed : T.textSecondary }]}
                          numberOfLines={1}
                        >
                          {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                          {item.dur ? ` · ${item.dur}` : ''}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.callRight}>
                      <Text style={[styles.callTime, { color: T.textMuted }]}>{item.time}</Text>
                      <TouchableOpacity
                        style={[styles.callBtn, { backgroundColor: T.answerGreen + '18' }]}
                        onPress={() => navigation.navigate('Setup')}
                        activeOpacity={0.7}
                        hitSlop={HIT_SLOP}
                      >
                        <Text style={styles.callBtnIcon}>📞</Text>
                      </TouchableOpacity>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ))
          )}
        </View>

        {/* Bottom padding for FAB */}
        <View style={styles.fabSpacer} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: T.answerGreen, shadowColor: T.answerGreen }]}
        onPress={() => navigation.navigate('DialPad')}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>＋</Text>
      </TouchableOpacity>

      {/* Bottom Nav */}
      <SafeAreaView edges={['bottom']} style={[styles.bottomNavWrapper, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
        <View style={styles.bottomNav}>
          <TouchableOpacity style={styles.navItem}>
            <Text style={styles.navIcon}>🏠</Text>
            <Text style={[styles.navLabel, { color: T.navActive }]}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => navigation.navigate('Contacts')}
          >
            <Text style={styles.navIcon}>👥</Text>
            <Text style={[styles.navLabel, { color: T.navInactive }]}>Contacts</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appBar: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.md,
  },
  greetingRow: { flexDirection: 'row', alignItems: 'center' },
  greetingText: { flex: 1 },
  greetingSub: { fontSize: FONT.sm },
  greetingName: { fontSize: FONT.xxl, fontWeight: '600', letterSpacing: -0.3 },
  capsuleSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: rs(10),
    gap: SPACING.sm,
    minHeight: TOUCH.sm,
  },
  searchIconBtn: { padding: rs(2) },
  searchBarIcon: { fontSize: FONT.md },
  capsuleTitle: {
    flex: 1,
    fontSize: FONT.md,
    fontWeight: '500',
    textAlign: 'center',
  },
  hamburgerBtn: { gap: rs(4), alignItems: 'flex-end', paddingLeft: SPACING.xs },
  hamburgerLine: { height: 2, width: rs(18), borderRadius: 2 },
  searchActiveBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: rs(8),
    gap: SPACING.sm,
    minHeight: TOUCH.sm,
  },
  searchInput: { flex: 1, fontSize: FONT.md, padding: 0 },
  cancelSearch: { fontSize: FONT.sm, fontWeight: '500' },
  scroll: { flex: 1 },
  scrollContent: { flexGrow: 1 },
  section: { paddingBottom: SPACING.xs },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: FONT.sm, fontWeight: '600' },
  seeAll: { fontSize: FONT.sm },
  favRow: {
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.lg,
    gap: SPACING.lg,
  },
  favItem: { alignItems: 'center', gap: rs(6), width: rw(56) },
  favAvatarWrapper: { position: 'relative' },
  favAvatar: {
    width: rw(52),
    height: rw(52),
    borderRadius: rw(26),
    alignItems: 'center',
    justifyContent: 'center',
  },
  favAvatarText: { color: '#FFF', fontSize: FONT.lg, fontWeight: '600' },
  onlineDot: {
    position: 'absolute',
    bottom: 1,
    right: 1,
    width: rs(12),
    height: rs(12),
    borderRadius: rs(6),
    borderWidth: 2,
  },
  favName: { fontSize: FONT.xs, textAlign: 'center', width: '100%' },
  sectionDivider: { height: SPACING.sm },
  groupHeader: { paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm },
  groupLabel: { fontSize: FONT.xs, fontWeight: '600', letterSpacing: 0.6 },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.md,
  },
  callAvatar: {
    width: rw(44),
    height: rw(44),
    borderRadius: rw(22),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  callAvatarText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  callInfo: { flex: 1, minWidth: 0 },
  callName: { fontSize: FONT.md, fontWeight: '500', marginBottom: rs(3) },
  callSubRow: { flexDirection: 'row', alignItems: 'center' },
  callSub: { fontSize: FONT.sm, flexShrink: 1 },
  callRight: { alignItems: 'flex-end', gap: rs(6), flexShrink: 0 },
  callTime: { fontSize: FONT.xs },
  callBtn: {
    width: rw(32),
    height: rw(32),
    borderRadius: rw(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  callBtnIcon: { fontSize: FONT.sm },
  emptyState: {
    alignItems: 'center',
    paddingVertical: SPACING.xxxl * 2,
    gap: SPACING.sm,
  },
  emptyIcon: { fontSize: rw(40) },
  emptyTitle: { fontSize: FONT.lg, fontWeight: '500' },
  emptySubtitle: { fontSize: FONT.sm, textAlign: 'center', paddingHorizontal: SPACING.xl },
  fabSpacer: { height: rw(80) },
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    bottom: rw(72),
    width: rw(54),
    height: rw(54),
    borderRadius: rw(27),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  fabIcon: { color: '#FFF', fontSize: FONT.xxl, fontWeight: '300' },
  bottomNavWrapper: { borderTopWidth: 1 },
  bottomNav: {
    flexDirection: 'row',
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xs,
  },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: rs(4), gap: rs(2) },
  navIcon: { fontSize: FONT.xxl },
  navLabel: { fontSize: FONT.xs, fontWeight: '500' },
});