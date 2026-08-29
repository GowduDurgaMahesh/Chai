import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, StatusBar, TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { supabase } from '../services/supabase';
import { useTheme } from '../constants/theme';
import {
  SkeletonContactRow, EmptyState, OfflineState, ContactRow,
} from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

type ContactsNav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

interface Contact {
  id: string;
  name: string;
  relation?: string;
  mood?: string;
  voice_id?: string;
}

export default function ContactsScreen() {
  const navigation = useNavigation<ContactsNav>();
  const T = useTheme();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  useEffect(() => { loadContacts(); }, []);

  const loadContacts = async () => {
    try {
      setIsOffline(false);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('contacts').select('*')
        .eq('user_id', user.id)
        .order('name', { ascending: true });
      if (error) throw error;
      if (data) setContacts(data);
    } catch (err: any) {
      const msg = err?.message || '';
      if (msg.includes('network') || msg.includes('fetch')) {
        setIsOffline(true);
      }
    } finally {
      setLoading(false);
    }
  };

  // Memoized filtered list
  const filtered = useMemo(() =>
    search
      ? contacts.filter(c =>
          c.name.toLowerCase().includes(search.toLowerCase())
        )
      : contacts,
    [contacts, search]
  );

  // Memoized callbacks — prevents ContactRow re-renders
  const handleContactPress = useCallback((id: string) => {
    navigation.navigate('ContactDetails', { contactId: id });
  }, [navigation]);

  const handleEditPress = useCallback((id: string) => {
    navigation.navigate('EditContact', { contactId: id });
  }, [navigation]);

  const handleAddPress = useCallback(() => {
    navigation.navigate('ContactSetup');
  }, [navigation]);

  // Memoized render item
  const renderItem = useCallback(({ item, index }: { item: Contact; index: number }) => (
    <ContactRow
      id={item.id}
      name={item.name}
      relation={item.relation}
      isLast={index === filtered.length - 1}
      onPress={() => handleContactPress(item.id)}
      onEditPress={() => handleEditPress(item.id)}
    />
  ), [filtered.length, handleContactPress, handleEditPress]);

  // Stable key extractor
  const keyExtractor = useCallback((item: Contact) => item.id, []);

  // Memoized separator
  const ItemSeparator = useCallback(() => null, []);

  // Memoized empty component
  const ListEmpty = useCallback(() => {
    if (loading) return null;
    if (isOffline) return <OfflineState onRetry={loadContacts} />;
    return (
      <EmptyState
        emoji="👥"
        title={search ? 'No contacts found' : 'No contacts yet'}
        message={
          search
            ? `No results for "${search}"`
            : 'Tap + to add your first contact'
        }
        actionLabel={!search ? 'Add Contact' : undefined}
        onAction={!search ? handleAddPress : undefined}
      />
    );
  }, [loading, isOffline, search, handleAddPress]);

  // Memoized header
  const ListHeader = useCallback(() => (
    loading ? (
      <>
        {[1, 2, 3, 4, 5, 6].map(i => <SkeletonContactRow key={i} />)}
      </>
    ) : null
  ), [loading]);

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.navBg}
      />

      {/* Header */}
      <View style={[S.topBar, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
        <Text style={[S.title, { color: T.textPrimary }]}>Contacts</Text>
        <View style={[S.searchBar, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <Text style={[S.searchIcon, { color: T.textMuted }]}>🔍</Text>
          <TextInput
            style={[S.searchInput, { color: T.textPrimary }]}
            placeholder="Search contacts..."
            placeholderTextColor={T.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={HIT_SLOP}>
              <Text style={[S.clearIcon, { color: T.textMuted }]}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ItemSeparatorComponent={ItemSeparator}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        contentContainerStyle={S.listContent}
        showsVerticalScrollIndicator={false}
        // Performance props
        removeClippedSubviews={true}
        maxToRenderPerBatch={12}
        initialNumToRender={12}
        windowSize={5}
        updateCellsBatchingPeriod={30}
        getItemLayout={(_data, index) => ({
          length: TOUCH.lg,
          offset: TOUCH.lg * index,
          index,
        })}
      />

      {/* FAB */}
      <TouchableOpacity
        style={[S.fab, { backgroundColor: T.answerGreen }]}
        onPress={handleAddPress}
        activeOpacity={0.85}
      >
        <Text style={S.fabIcon}>＋</Text>
      </TouchableOpacity>

      {/* Bottom Nav */}
      <SafeAreaView
        edges={['bottom']}
        style={[S.navWrapper, { backgroundColor: T.navBg, borderTopColor: T.divider }]}
      >
        <View style={S.nav}>
          <TouchableOpacity
            style={S.navItem}
            onPress={() => navigation.navigate('Home')}
          >
            <View style={S.navPill}>
              <Text style={S.navIcon}>🏠</Text>
            </View>
            <Text style={[S.navLabel, { color: T.navInactive }]}>Home</Text>
          </TouchableOpacity>
          <TouchableOpacity style={S.navItem}>
            <View style={[S.navPill, { backgroundColor: T.answerGreen + '18' }]}>
              <Text style={S.navIcon}>👥</Text>
            </View>
            <Text style={[S.navLabel, { color: T.answerGreen }]}>Contacts</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    gap: SPACING.sm,
  },
  title: { fontSize: FONT.xxl, fontWeight: '700', letterSpacing: -0.3 },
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
  listContent: { flexGrow: 1, paddingBottom: rw(100) },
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
    shadowColor: '#00C853',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  fabIcon: { color: '#FFF', fontSize: FONT.xxl, fontWeight: '300' },
  navWrapper: { borderTopWidth: 1 },
  nav: { flexDirection: 'row', paddingTop: SPACING.sm, paddingBottom: rs(4) },
  navItem: { flex: 1, alignItems: 'center', gap: rs(3) },
  navPill: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: rs(5),
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navIcon: { fontSize: FONT.xl },
  navLabel: { fontSize: FONT.xs, fontWeight: '600' },
});