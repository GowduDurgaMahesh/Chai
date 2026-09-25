import React, { useState, useCallback, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, FlatList,
  StyleSheet, StatusBar, TextInput, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { supabase } from '../services/supabase';
import { useStrings } from '../localization/LocalizationContext';
import {
  ContactRow, EmptyState, SkeletonContactRow, Icon, ICONS,
} from '../components/ui';
import {
  SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs,
} from '../constants/responsive';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Contact {
  id: string;
  name: string;
  relation?: string;
  mood?: string;
  situation?: string;
  voice_id?: string | null;
  is_favorite?: boolean;
  call_count?: number;
  last_called_at?: string | null;
}

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function ContactsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();

  const [contacts, setContacts]   = useState<Contact[]>([]);
  const [loading, setLoading]     = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]       = useState('');
  const [loadError, setLoadError] = useState('');

  // ── Load on focus ─────────────────────────────────────────────────────────
  useFocusEffect(
    useCallback(() => {
      loadContacts(false);
    }, [])
  );

  const loadContacts = async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setLoadError('');

    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error('Not authenticated');

      const { data, error: dbError } = await supabase
        .from('contacts')
        .select('*')
        .eq('user_id', user.id)
        .order('is_favorite', { ascending: false })
        .order('name',        { ascending: true });

      if (dbError) throw dbError;
      setContacts(data ?? []);
    } catch (err: any) {
      setLoadError(err?.message ?? 'Could not load contacts');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleRowPress = useCallback((contactId: string) => {
    navigation.navigate('ContactDetails', { contactId });
  }, [navigation]);

  const handleEditPress = useCallback((contactId: string) => {
    navigation.navigate('EditContact', { contactId });
  }, [navigation]);

  const handleCallPress = useCallback((contact: Contact) => {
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
      voiceId:     contact.voice_id ?? undefined,
      contactName: contact.name,
    });
  }, [navigation]);

  // ── Filter ────────────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.relation?.toLowerCase() ?? '').includes(q)
    );
  }, [contacts, search]);

  // ── List item ─────────────────────────────────────────────────────────────
  const renderItem = useCallback(
    ({ item, index }: { item: Contact; index: number }) => (
      <ContactRow
        id={item.id}
        name={item.name}
        relation={item.relation}
        isFavorite={item.is_favorite}
        isLast={index === filtered.length - 1}
        onPress={() => handleRowPress(item.id)}
        onEditPress={() => handleEditPress(item.id)}
        onCallPress={() => handleCallPress(item)}
      />
    ),
    [filtered.length, handleRowPress, handleEditPress, handleCallPress]
  );

  // ── Empty state ───────────────────────────────────────────────────────────
  const ListEmpty = useCallback(() => {
    if (loading) {
      return (
        <View>
          {[1, 2, 3, 4, 5].map(i => <SkeletonContactRow key={i} />)}
        </View>
      );
    }
    if (loadError) {
      return (
        <EmptyState
          emoji="⚠️"
          title="Could not load contacts"
          message={loadError}
          actionLabel={t.retry}
          onAction={() => loadContacts(false)}
        />
      );
    }
    if (search.trim()) {
      return (
        <EmptyState
          emoji="🔍"
          title={t.noResultsFound}
          message={t.noResultsFor(search.trim())}
        />
      );
    }
    return (
      <EmptyState
        emoji="👥"
        title={t.noContactsYet}
        message={t.tapToAddContact}
        actionLabel={t.addContact}
        onAction={() => navigation.navigate('ContactSetup')}
      />
    );
  }, [loading, loadError, search, t, navigation]);

  // ── Render ────────────────────────────────────────────────────────────────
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

        <Text style={[S.headerTitle, { color: T.textPrimary }]}>
          {t.contacts}
        </Text>

        <TouchableOpacity
          style={S.headerSide}
          onPress={() => navigation.navigate('ContactSetup')}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Add contact"
          accessibilityRole="button"
        >
          <Icon name={ICONS.add} size={24} color={T.answerGreen} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={[S.searchWrap, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
        <View style={[S.searchBox, { backgroundColor: T.searchBg }]}>
          <Icon name={ICONS.search} size={16} color={T.textMuted} />
          <TextInput
            style={[S.searchInput, { color: T.textPrimary }]}
            placeholder={t.searchContacts}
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

      {/* Make a Call banner — only when contacts exist and not searching */}
      {!search.trim() && contacts.length > 0 && !loading && (
        <TouchableOpacity
          style={[S.makeCallCard, { backgroundColor: T.answerGreen }]}
          onPress={() => navigation.navigate('Setup')}
          activeOpacity={0.85}
          accessibilityLabel="Make a new AI call"
          accessibilityRole="button"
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

      {/* Contact list */}
      <FlatList
        data={loading ? [] : filtered}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListEmptyComponent={<ListEmpty />}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadContacts(true)}
            tintColor={T.answerGreen}
            colors={[T.answerGreen]}
          />
        }
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={
          (!loading && filtered.length === 0) ? S.emptyFlex : undefined
        }
        style={[S.list, { backgroundColor: T.bg }]}
      />

      {/* FAB — Add Contact */}
      <TouchableOpacity
        style={[S.fab, { backgroundColor: T.answerGreen }]}
        onPress={() => navigation.navigate('ContactSetup')}
        activeOpacity={0.85}
        accessibilityLabel="Add contact"
        accessibilityRole="button"
      >
        <Icon name={ICONS.add} size={18} color="#FFF" />
        <Text style={S.fabText}>{t.addContact}</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  container: { flex: 1 },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerSide: {
    width: TOUCH.sm, alignItems: 'center', justifyContent: 'center',
  },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600',
    textAlign: 'center', letterSpacing: -0.2,
  },

  // Search
  searchWrap: {
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm, borderBottomWidth: 1,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md, height: rs(40),
  },
  searchInput: { flex: 1, fontSize: FONT.md, paddingVertical: 0 },

  // Make a Call card
  makeCallCard: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    marginHorizontal: SPACING.xl,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
    borderRadius: RADIUS.lg,
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    minHeight: TOUCH.lg,
    elevation: 3,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
  },
  makeCallIconBox: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  makeCallText: { flex: 1, minWidth: 0 },
  makeCallTitle: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  makeCallSub: { color: 'rgba(255,255,255,0.8)', fontSize: FONT.xs, marginTop: rs(2) },

  // List
  list: { flex: 1 },
  emptyFlex: { flexGrow: 1, justifyContent: 'center' },

  // FAB
  fab: {
    position: 'absolute', bottom: SPACING.xxl, right: SPACING.xl,
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    elevation: 6,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35, shadowRadius: 10,
  },
  fabText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },
});