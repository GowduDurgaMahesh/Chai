import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { supabase, getCallHistory } from '../services/supabase';
import { useTheme, getAvatarColor } from '../constants/theme';
import { PERSONAS } from '../constants/callConfig';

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

  const groups = Array.from(new Set(calls.map(c => c.group)));
  const callTypeIcon = (type: string) => type === 'outgoing' ? '↗' : '↙';
  const callTypeColor = (type: string) =>
    type === 'missed' ? T.endRed : type === 'outgoing' ? T.answerGreen : T.textSecondary;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={T.navBg} />

      {/* App Bar */}
      <View style={[styles.appBar, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
        <View style={styles.greeting}>
          <Text style={[styles.greetingSub, { color: T.textMuted }]}>{greeting}</Text>
          <Text style={[styles.greetingName, { color: T.textPrimary }]}>{userName || 'Welcome'}</Text>
        </View>

        {/* Capsule Search Bar */}
        <View style={[styles.capsuleSearch, { backgroundColor: T.searchBg, borderColor: T.divider }]}>
          <Text style={[styles.capsuleIcon, { color: T.textMuted }]}>🔍</Text>
          <Text style={[styles.capsuleTitle, { color: T.textSecondary }]}>Chai</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Settings')}
            style={styles.hamburgerBtn}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <View style={[styles.hamburgerLine, { backgroundColor: T.textSecondary }]} />
            <View style={[styles.hamburgerLine, { backgroundColor: T.textSecondary, width: 14 }]} />
            <View style={[styles.hamburgerLine, { backgroundColor: T.textSecondary }]} />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView style={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* Favorites */}
        <View style={[styles.section, { backgroundColor: T.navBg }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: T.textPrimary }]}>Quick Dial</Text>
            <TouchableOpacity>
              <Text style={[styles.seeAll, { color: T.textSecondary }]}>See all</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.favRow}>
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

        <View style={[styles.sectionDivider, { backgroundColor: T.bg }]} />

        {/* Call History */}
        <View style={[styles.section, { backgroundColor: T.navBg }]}>
          {groups.map(group => (
            <View key={group}>
              <View style={[styles.groupHeader, { backgroundColor: T.bg }]}>
                <Text style={[styles.groupLabel, { color: T.textMuted }]}>
                  {group.toUpperCase()}
                </Text>
              </View>
              {calls.filter(c => c.group === group).map((item, index, arr) => (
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
                    <Text style={[styles.callName, { color: item.type === 'missed' ? T.endRed : T.textPrimary }]}>
                      {item.name}
                    </Text>
                    <View style={styles.callSubRow}>
                      <Text style={{ color: callTypeColor(item.type), fontSize: 13 }}>
                        {callTypeIcon(item.type)}{' '}
                      </Text>
                      <Text style={[styles.callSub, { color: item.type === 'missed' ? T.endRed : T.textSecondary }]}>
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
                    >
                      <Text style={{ fontSize: 14 }}>📞</Text>
                    </TouchableOpacity>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ))}
        </View>

        <View style={{ height: 100 }} />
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
      <View style={[styles.bottomNav, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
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
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  appBar: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14, borderBottomWidth: 1, gap: 12 },
  greeting: { gap: 2 },
  greetingSub: { fontSize: 13 },
  greetingName: { fontSize: 22, fontWeight: '600', letterSpacing: -0.3 },
  capsuleSearch: { flexDirection: 'row', alignItems: 'center', borderRadius: 50, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 11, gap: 10 },
  capsuleIcon: { fontSize: 15 },
  capsuleTitle: { flex: 1, fontSize: 15, fontWeight: '500', textAlign: 'center', marginLeft: -10 },
  hamburgerBtn: { gap: 4, alignItems: 'flex-end', paddingLeft: 4 },
  hamburgerLine: { height: 2, width: 18, borderRadius: 2 },
  scroll: { flex: 1 },
  section: { paddingBottom: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 10 },
  sectionTitle: { fontSize: 13, fontWeight: '600', letterSpacing: -0.1 },
  seeAll: { fontSize: 13 },
  favRow: { paddingHorizontal: 20, paddingBottom: 16, gap: 16 },
  favItem: { alignItems: 'center', gap: 6, width: 56 },
  favAvatarWrapper: { position: 'relative' },
  favAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  favAvatarText: { color: '#FFF', fontSize: 18, fontWeight: '600' },
  onlineDot: { position: 'absolute', bottom: 1, right: 1, width: 13, height: 13, borderRadius: 7, borderWidth: 2 },
  favName: { fontSize: 12, textAlign: 'center', width: '100%' },
  sectionDivider: { height: 8 },
  groupHeader: { paddingHorizontal: 20, paddingVertical: 8 },
  groupLabel: { fontSize: 11, fontWeight: '600', letterSpacing: 0.6 },
  callRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, gap: 14 },
  callAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  callAvatarText: { color: '#FFF', fontSize: 15, fontWeight: '600' },
  callInfo: { flex: 1 },
  callName: { fontSize: 15, fontWeight: '500', marginBottom: 3 },
  callSubRow: { flexDirection: 'row', alignItems: 'center' },
  callSub: { fontSize: 13 },
  callRight: { alignItems: 'flex-end', gap: 6 },
  callTime: { fontSize: 12 },
  callBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', right: 20, bottom: 80, width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', elevation: 6, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 12 },
  fabIcon: { color: '#FFF', fontSize: 24, fontWeight: '300' },
  bottomNav: { flexDirection: 'row', borderTopWidth: 1, paddingBottom: 8, paddingTop: 8 },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: 4, gap: 2 },
  navIcon: { fontSize: 22 },
  navLabel: { fontSize: 11, fontWeight: '500' },
});