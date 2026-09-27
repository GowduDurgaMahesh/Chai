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
  ContactRow, SkeletonContactRow, Icon, ICONS,
} from '../components/ui';
import {
  SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs,
} from '../constants/responsive';

// ─── Types ────────────────────────────────────────────────────────────────────
interface Contact {
  id:            string;
  name:          string;
  relation?:     string;
  mood?:         string;
  situation?:    string;
  voice_id?:     string | null;
  is_favorite?:  boolean;
  call_count?:   number;
  last_called_at?: string | null;
}

// ─── Inline state components ──────────────────────────────────────────────────
// All use Icon instead of emoji Text for cross-device consistency.

function EmptyContacts({ onAdd, t }: {
  onAdd: () => void;
  t: ReturnType<typeof useStrings>;
}) {
  const T = useTheme();
  return (
    <View style={ES.wrap}>
      <View style={[ES.iconBox, { backgroundColor: T.surface }]}>
        <Icon name={ICONS.contactsOut} size={32} color={T.textMuted} />
      </View>
      <Text style={[ES.title, { color: T.textPrimary }]}>{t.noContactsYet}</Text>
      <Text style={[ES.msg, { color: T.textMuted }]}>{t.tapToAddContact}</Text>
      <TouchableOpacity
        style={[ES.btn, { backgroundColor: T.answerGreen }]}
        onPress={onAdd}
        activeOpacity={0.85}
      >
        <Text style={ES.btnText}>{t.addContact}</Text>
      </TouchableOpacity>
    </View>
  );
}

function ErrorContacts({ message, onRetry, t }: {
  message:  string;
  onRetry:  () => void;
  t:        ReturnType<typeof useStrings>;
}) {
  const T = useTheme();
  return (
    <View style={ES.wrap}>
      <View style={[ES.iconBox, { backgroundColor: T.endRed + '12' }]}>
        <Icon name={ICONS.warning} size={32} color={T.endRed} />
      </View>
      <Text style={[ES.title, { color: T.textPrimary }]}>Could not load contacts</Text>
      <Text style={[ES.msg, { color: T.textMuted }]}>{message}</Text>
      <TouchableOpacity
        style={[ES.btn, { backgroundColor: T.answerGreen }]}
        onPress={onRetry}
        activeOpacity={0.85}
      >
        <Text style={ES.btnText}>{t.retry}</Text>
      </TouchableOpacity>
    </View>
  );
}

function NoResults({ query, t }: {
  query: string;
  t:     ReturnType<typeof useStrings>;
}) {
  const T = useTheme();
  return (
    <View style={ES.wrap}>
      <View style={[ES.iconBox, { backgroundColor: T.surface }]}>
        <Icon name={ICONS.search} size={32} color={T.textMuted} />
      </View>
      <Text style={[ES.title, { color: T.textPrimary }]}>{t.noResultsFound}</Text>
      <Text style={[ES.msg, { color: T.textMuted }]}>{t.noResultsFor(query)}</Text>
    </View>
  );
}

const ES = StyleSheet.create({
  wrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: SPACING.xxxl, gap: SPACING.md,
  },
  iconBox: {
    width: rw(64), height: rw(64), borderRadius: rw(32),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm,
  },
  title: { fontSize: FONT.xl, fontWeight: '600', color: '#202124', textAlign: 'center', letterSpacing: -0.2 },
  msg:   { fontSize: FONT.sm, color: '#9AA0A6', textAlign: 'center', lineHeight: rs(20) },
  btn:   {
    marginTop: SPACING.sm, backgroundColor: '#16A34A',
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.xxl,
    paddingVertical: SPACING.md, minHeight: TOUCH.md,
  },
  btnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
});

// ─── Screen ───────────────────────────────────────────────────────────────────
export default function ContactsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();

  const [contacts, setContacts]     = useState<Contact[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');
  const [loadError, setLoadError]   = useState('');

  useFocusEffect(
    useCallback(() => { loadContacts(false); }, [])
  );

  const loadContacts = async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else { setLoading(true); setLoadError(''); }

    try {
      const { data: { user }, error: authErr } = await supabase.auth.getUser();
      if (authErr || !user) throw new Error('Not authenticated');

      const { data, error: dbErr } = await supabase
        .from('contacts')
        .select('id, name, relation, mood, situation, voice_id, is_favorite, call_count, last_called_at')
        .eq('user_id', user.id)
        .order('is_favorite', { ascending: false })
        .order('name',        { ascending: true });

      if (dbErr) throw new Error(dbErr.message);
      setContacts(data ?? []);
      setLoadError('');
    } catch (err: any) {
      setLoadError(err?.message ?? 'Unknown error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleRowPress  = useCallback((id: string) => navigation.navigate('ContactDetails', { contactId: id }), [navigation]);
  const handleEditPress = useCallback((id: string) => navigation.navigate('EditContact',     { contactId: id }), [navigation]);

  const handleCallPress = useCallback((contact: Contact) => {
    navigation.navigate('Dialing', {
      personaKey:  'friend',
      situation: {
        id:    'custom',
        label: contact.situation || 'Just wanted to hear your voice',
        emoji: '📞',
      },
      moodKey:     (contact.mood?.toLowerCase() ?? 'calm') as any,
      callType:    'listen',
      contactId:   contact.id,
      voiceId:     contact.voice_id ?? undefined,
      contactName: contact.name,
    });
  }, [navigation]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(c =>
      c.name.toLowerCase().includes(q) ||
      (c.relation?.toLowerCase() ?? '').includes(q)
    );
  }, [contacts, search]);

  const renderItem = useCallback(
    ({ item, index }: { item: Contact; index: number }) => (
      <ContactRow
        id={item.id}
        name={item.name}
        relation={item.relation}
        isFavorite={item.is_favorite}
        isLast={index === filtered.length - 1}
        onPress={()       => handleRowPress(item.id)}
        onEditPress={()   => handleEditPress(item.id)}
        onCallPress={()   => handleCallPress(item)}
      />
    ),
    [filtered.length, handleRowPress, handleEditPress, handleCallPress]
  );

  // ── Skeleton ──────────────────────────────────────────────────────────────
  const SkeletonList = () => (
    <View>
      {[1,2,3,4,5].map(i => (
        <View key={i} style={[SK.row, { borderBottomColor: T.divider }]}>
          <View style={[SK.avatar, { backgroundColor: T.surface }]} />
          <View style={SK.lines}>
            <View style={[SK.line1, { backgroundColor: T.surface }]} />
            <View style={[SK.line2, { backgroundColor: T.surface }]} />
          </View>
        </View>
      ))}
    </View>
  );

  const showFlatList = !loading && !loadError && contacts.length > 0;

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
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{t.contacts}</Text>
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

      {/* Search — only when contacts are loaded */}
      {!loading && !loadError && contacts.length > 0 && (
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
      )}

      {/* Make a Call banner */}
      {!loading && !loadError && contacts.length > 0 && !search.trim() && (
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
      {showFlatList ? (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderItem}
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
          ListEmptyComponent={
            search.trim()
              ? <NoResults query={search.trim()} t={t} />
              : null
          }
          style={[S.list, { backgroundColor: T.bg }]}
          contentContainerStyle={filtered.length === 0 ? S.emptyFlex : undefined}
        />
      ) : (
        <View style={S.bodyWrap}>
          {loading ? (
            <SkeletonList />
          ) : loadError ? (
            <ErrorContacts
              message={loadError}
              onRetry={() => loadContacts(false)}
              t={t}
            />
          ) : (
            <EmptyContacts
              onAdd={() => navigation.navigate('ContactSetup')}
              t={t}
            />
          )}
        </View>
      )}

      {/* FAB */}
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

// ─── Skeleton styles ──────────────────────────────────────────────────────────
const SK = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    borderBottomWidth: 1, gap: SPACING.md, minHeight: TOUCH.lg,
  },
  avatar: { width: rw(44), height: rw(44), borderRadius: rw(22), flexShrink: 0 },
  lines:  { flex: 1, gap: SPACING.sm },
  line1:  { height: rs(14), borderRadius: RADIUS.sm, width: '55%' },
  line2:  { height: rs(11), borderRadius: RADIUS.sm, width: '35%' },
});

// ─── Main styles ──────────────────────────────────────────────────────────────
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
  emptyFlex: { flexGrow: 1, justifyContent: 'center' },
  bodyWrap:  { flex: 1 },

  fab: {
    position: 'absolute', bottom: SPACING.xxl, right: SPACING.xl,
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    elevation: 6, shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 10,
  },
  fabText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },
});