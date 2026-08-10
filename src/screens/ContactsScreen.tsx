import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, StatusBar, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { supabase } from '../services/supabase';
import { useTheme, getAvatarColor } from '../constants/theme';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

type ContactsNav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

export default function ContactsScreen() {
  const navigation = useNavigation<ContactsNav>();
  const T = useTheme();
  const [contacts, setContacts] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => { loadContacts(); }, []);

  const loadContacts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('contacts').select('*')
        .eq('user_id', user.id)
        .order('name', { ascending: true });
      if (data) setContacts(data);
    } catch (err) { console.log('[Contacts]', err); }
  };

  const filtered = contacts.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase())
  );

  const renderContact = ({ item, index }: { item: any; index: number }) => (
    <TouchableOpacity
      style={[
        styles.contactRow,
        { backgroundColor: T.navBg, borderBottomColor: T.divider },
        index === filtered.length - 1 && { borderBottomWidth: 0 },
      ]}
      onPress={() => navigation.navigate('ContactDetails', { contactId: item.id })}
      activeOpacity={0.7}
    >
      <View style={[styles.avatar, { backgroundColor: getAvatarColor(item.name) }]}>
        <Text style={styles.avatarText}>
          {item.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)}
        </Text>
      </View>
      <View style={styles.contactInfo}>
        <Text style={[styles.contactName, { color: T.textPrimary }]} numberOfLines={1}>
          {item.name}
        </Text>
        {item.relation ? (
          <Text style={[styles.contactSub, { color: T.textMuted }]} numberOfLines={1}>
            {item.relation}
          </Text>
        ) : null}
      </View>
      <TouchableOpacity
        style={[styles.editBtn, { backgroundColor: T.surface }]}
        onPress={() => navigation.navigate('EditContact', { contactId: item.id })}
        activeOpacity={0.7}
        hitSlop={HIT_SLOP}
      >
        <Text style={styles.editIcon}>✏️</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle="dark-content" backgroundColor={T.navBg} />

      {/* Header + Search */}
      <View style={[styles.topBar, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
        <Text style={[styles.title, { color: T.textPrimary }]}>Contacts</Text>
        <View style={[styles.searchBar, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <Text style={[styles.searchIcon, { color: T.textMuted }]}>🔍</Text>
          <TextInput
            style={[styles.searchInput, { color: T.textPrimary }]}
            placeholder="Search contacts…"
            placeholderTextColor={T.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={HIT_SLOP}>
              <Text style={[styles.clearIcon, { color: T.textMuted }]}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Contact List */}
      <FlatList
        data={filtered}
        keyExtractor={item => item.id}
        renderItem={renderContact}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={[styles.emptyText, { color: T.textPrimary }]}>
              {search ? 'No contacts found' : 'No contacts yet'}
            </Text>
            <Text style={[styles.emptySubText, { color: T.textMuted }]}>
              {search ? `No results for "${search}"` : 'Tap + to add your first contact'}
            </Text>
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: T.answerGreen, shadowColor: T.answerGreen }]}
        onPress={() => navigation.navigate('ContactSetup')}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>＋</Text>
      </TouchableOpacity>

      {/* Bottom Nav */}
      <SafeAreaView
        edges={['bottom']}
        style={[styles.bottomNavWrapper, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
      >
        <View style={styles.bottomNav}>
          <TouchableOpacity
            style={styles.navItem}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={styles.navIcon}>🏠</Text>
            <Text style={[styles.navLabel, { color: T.navInactive }]}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.navItem}>
            <Text style={styles.navIcon}>👥</Text>
            <Text style={[styles.navLabel, { color: T.navActive }]}>Contacts</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  title: { fontSize: FONT.xxl, fontWeight: '600', letterSpacing: -0.3 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: rs(8),
    gap: SPACING.sm,
    minHeight: TOUCH.sm,
  },
  searchIcon: { fontSize: FONT.md },
  searchInput: { flex: 1, fontSize: FONT.md, padding: 0 },
  clearIcon: { fontSize: FONT.sm },
  listContent: {
    flexGrow: 1,
    paddingBottom: rw(100),
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.md,
    minHeight: TOUCH.lg,
  },
  avatar: {
    width: rw(44),
    height: rw(44),
    borderRadius: rw(22),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '700', letterSpacing: 0.4 },
  contactInfo: { flex: 1, minWidth: 0 },
  contactName: { fontSize: FONT.md, fontWeight: '500' },
  contactSub: { fontSize: FONT.sm, marginTop: rs(2) },
  editBtn: {
    width: TOUCH.sm,
    height: TOUCH.sm,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  editIcon: { fontSize: FONT.sm },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxxl * 2,
    gap: SPACING.sm,
  },
  emptyIcon: { fontSize: rw(44) },
  emptyText: { fontSize: FONT.lg, fontWeight: '500' },
  emptySubText: { fontSize: FONT.sm, textAlign: 'center', paddingHorizontal: SPACING.xl },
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