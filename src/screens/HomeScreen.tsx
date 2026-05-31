import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, SafeAreaView, StatusBar, TextInput, ScrollView,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { PERSONAS, RecentCall, formatCallTime, formatCallDuration } from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';
import { getCallHistory } from '../services/supabase';

type HomeNav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

const MOCK_CALLS: RecentCall[] = [
  { id: '1', personaKey: 'partner', timestamp: new Date(Date.now() - 25 * 60 * 1000), duration: 342, callType: 'talk', missed: false },
  { id: '2', personaKey: 'mom', timestamp: new Date(Date.now() - 3 * 60 * 60 * 1000), duration: 189, callType: 'listen', missed: false },
  { id: '3', personaKey: 'friend', timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000), duration: 0, callType: 'listen', missed: true },
  { id: '4', personaKey: 'listener', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), duration: 512, callType: 'talk', missed: false },
  { id: '5', personaKey: 'dad', timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), duration: 78, callType: 'listen', missed: false },
];

const FILTERS = ['All', 'Missed', 'Contacts'];
const FAVORITES = ['partner', 'mom', 'friend', 'dad', 'listener'];

export default function HomeScreen() {
  const navigation = useNavigation<HomeNav>();
  const T = useTheme();
  const [activeFilter, setActiveFilter] = useState('All');
  const [activeTab, setActiveTab] = useState('Home');
  const [search, setSearch] = useState('');
  const [callHistory, setCallHistory] = useState<RecentCall[]>(MOCK_CALLS);

  useEffect(() => {
    loadCallHistory();
  }, []);

  const loadCallHistory = async () => {
    try {
      const data = await getCallHistory();
      if (data && data.length > 0) {
        const mapped = data.map((item: any) => ({
          id: item.id,
          personaKey: item.persona as any,
          timestamp: new Date(item.created_at),
          duration: item.duration,
          callType: item.call_type as any,
          missed: false,
        }));
        setCallHistory(mapped);
      }
    } catch {
      setCallHistory(MOCK_CALLS);
    }
  };

  const filteredCalls = callHistory.filter(call => {
    if (activeFilter === 'Missed') return call.missed;
    return true;
  });

  const todayCalls = filteredCalls.filter(call => {
    const diff = Date.now() - call.timestamp.getTime();
    return diff < 24 * 60 * 60 * 1000;
  });

  const yesterdayCalls = filteredCalls.filter(call => {
    const diff = Date.now() - call.timestamp.getTime();
    return diff >= 24 * 60 * 60 * 1000;
  });

  const renderCall = ({ item }: { item: RecentCall }) => {
    const persona = PERSONAS[item.personaKey] || PERSONAS['friend'];
    const avatarColor = getAvatarColor(persona.name);
    return (
      <TouchableOpacity
        style={styles.callRow}
        onPress={() => navigation.navigate('Setup')}
        activeOpacity={0.7}
      >
        <View style={[styles.rowAvatar, { backgroundColor: avatarColor }]}>
          <Text style={styles.rowAvatarText}>{persona.name.charAt(0)}</Text>
        </View>
        <View style={styles.rowInfo}>
          <Text style={[styles.rowName, { color: item.missed ? T.endRed : T.textPrimary }]}>
            {persona.name}
          </Text>
          <View style={styles.rowSubRow}>
            <Text style={[styles.rowArrow, { color: item.missed ? T.endRed : T.textSecondary }]}>
              {item.missed ? '↙' : '↗'}
            </Text>
            <Text style={[styles.rowSub, { color: item.missed ? T.endRed : T.textSecondary }]}>
              {item.missed ? 'Missed' : formatCallDuration(item.duration)} · {persona.label}
            </Text>
          </View>
        </View>
        <View style={styles.rowRight}>
          <Text style={[styles.rowTime, { color: T.textMuted }]}>
            {formatCallTime(item.timestamp)}
          </Text>
          <TouchableOpacity onPress={() => navigation.navigate('Setup')}>
            <Text style={[styles.rowCallIcon, { color: T.blue }]}>📞</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle={T.bg === '#FFFFFF' ? 'dark-content' : 'light-content'} backgroundColor={T.bg} />

      {/* Top bar */}
      <View style={[styles.topBar, { backgroundColor: T.bg }]}>
        <TouchableOpacity>
          <Text style={[styles.menuIcon, { color: T.textSecondary }]}>☰</Text>
        </TouchableOpacity>
        <View style={[styles.searchBar, { backgroundColor: T.searchBg }]}>
          <Text style={[styles.searchIcon, { color: T.textSecondary }]}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: T.textPrimary }]}
            placeholder="Search contacts"
            placeholderTextColor={T.textSecondary}
            value={search}
            onChangeText={setSearch}
          />
          <Text style={[styles.micIcon, { color: T.textSecondary }]}>🎤</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('Settings' as any)}>
          <View style={[styles.profileBtn, { backgroundColor: getAvatarColor('User') }]}>
            <Text style={styles.profileText}>U</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* Filter tabs */}
      <View style={[styles.filterRow, { borderBottomColor: T.divider }]}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filterTab, activeFilter === f && { borderBottomColor: T.blue, borderBottomWidth: 2 }]}
            onPress={() => setActiveFilter(f)}
          >
            <Text style={[styles.filterText, { color: activeFilter === f ? T.blue : T.textSecondary }]}>
              {f}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Favorites */}
        <View style={styles.favSection}>
          <View style={styles.favHeader}>
            <Text style={[styles.favTitle, { color: T.blue }]}>Favorites</Text>
            <TouchableOpacity>
              <Text style={[styles.viewAll, { color: T.blue }]}>View all</Text>
            </TouchableOpacity>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {FAVORITES.map(key => {
              const persona = PERSONAS[key as keyof typeof PERSONAS];
              const color = getAvatarColor(persona.name);
              return (
                <TouchableOpacity
                  key={key}
                  style={styles.favItem}
                  onPress={() => navigation.navigate('Setup')}
                >
                  <View style={[styles.favAvatar, { backgroundColor: color }]}>
                    <Text style={styles.favAvatarText}>{persona.name.charAt(0)}</Text>
                  </View>
                  <Text style={[styles.favName, { color: T.textSecondary }]} numberOfLines={1}>
                    {persona.name}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={[styles.divider, { backgroundColor: T.divider }]} />

        {/* Today */}
        {todayCalls.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: T.textSecondary }]}>Today</Text>
            <FlatList
              data={todayCalls}
              keyExtractor={i => i.id}
              renderItem={renderCall}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: T.divider }]} />}
            />
          </>
        )}

        {/* Yesterday */}
        {yesterdayCalls.length > 0 && (
          <>
            <Text style={[styles.sectionLabel, { color: T.textSecondary }]}>Yesterday</Text>
            <FlatList
              data={yesterdayCalls}
              keyExtractor={i => i.id}
              renderItem={renderCall}
              scrollEnabled={false}
              ItemSeparatorComponent={() => <View style={[styles.separator, { backgroundColor: T.divider }]} />}
            />
          </>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: T.answerGreen }]}
        onPress={() => navigation.navigate('Setup')}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>📞</Text>
      </TouchableOpacity>

      {/* Bottom nav */}
      <View style={[styles.bottomNav, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
        {[
          { icon: '🏠', label: 'Home', tab: 'Home' },
          { icon: '⌨️', label: 'Keypad', tab: 'Keypad' },
          { icon: '📱', label: 'Voicemail', tab: 'Voicemail' },
        ].map(item => (
          <TouchableOpacity
            key={item.tab}
            style={styles.navItem}
            onPress={() => {
              setActiveTab(item.tab);
              if (item.tab === 'Keypad') navigation.navigate('Setup');
            }}
          >
            <Text style={styles.navIcon}>{item.icon}</Text>
            <Text style={[styles.navLabel, { color: activeTab === item.tab ? T.navActive : T.navInactive }]}>
              {item.label}
            </Text>
            {activeTab === item.tab && (
              <View style={[styles.navIndicator, { backgroundColor: T.navActive }]} />
            )}
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, gap: 12 },
  menuIcon: { fontSize: 22 },
  searchBar: { flex: 1, flexDirection: 'row', alignItems: 'center', borderRadius: 24, paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, fontSize: 16, padding: 0 },
  micIcon: { fontSize: 16 },
  profileBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  profileText: { color: '#FFF', fontSize: 14, fontWeight: '600' },
  filterRow: { flexDirection: 'row', paddingHorizontal: 16, borderBottomWidth: 1 },
  filterTab: { paddingVertical: 12, paddingHorizontal: 16, marginRight: 8 },
  filterText: { fontSize: 14, fontWeight: '500' },
  favSection: { paddingTop: 16, paddingHorizontal: 16 },
  favHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  favTitle: { fontSize: 14, fontWeight: '600' },
  viewAll: { fontSize: 13 },
  favItem: { alignItems: 'center', marginHorizontal: 8, width: 56 },
  favAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  favAvatarText: { color: '#FFF', fontSize: 22, fontWeight: '400' },
  favName: { fontSize: 12, textAlign: 'center' },
  divider: { height: 1, marginVertical: 8 },
  sectionLabel: { fontSize: 13, fontWeight: '500', paddingHorizontal: 20, paddingVertical: 8 },
  callRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10, gap: 14 },
  separator: { height: 1, marginLeft: 74 },
  rowAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  rowAvatarText: { color: '#FFF', fontSize: 18, fontWeight: '400' },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 16, fontWeight: '400' },
  rowSubRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  rowArrow: { fontSize: 12 },
  rowSub: { fontSize: 13 },
  rowRight: { alignItems: 'flex-end', gap: 4 },
  rowTime: { fontSize: 12 },
  rowCallIcon: { fontSize: 18 },
  fab: { position: 'absolute', bottom: 80, right: 20, width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', elevation: 6 },
  fabIcon: { fontSize: 24 },
  bottomNav: { flexDirection: 'row', paddingTop: 8, paddingBottom: 8, borderTopWidth: 1 },
  navItem: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: 4 },
  navIcon: { fontSize: 22 },
  navLabel: { fontSize: 11, fontWeight: '500' },
  navIndicator: { width: 20, height: 2, borderRadius: 1, marginTop: 2 },
});