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
  SkeletonContactRow, EmptyState, OfflineState, ContactRow, Icon, ICONS,
} from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { useStrings } from '../localization/LocalizationContext';
import { SHADOW } from '../constants/design';

type ContactsNav = NativeStackNavigationProp<RootStackParamList, 'Home'>;

interface Contact {
  id: string;
  name: string;
  relation?: string;
  mood?: string;
  voice_id?: string;
  situation?: string;
  is_favorite?: boolean;
}

const NAV_H = rs(56);
const FAB_SIZE = rw(52);

export default function ContactsScreen() {
  const navigation = useNavigation<ContactsNav>();
  const T = useTheme();
  const t = useStrings();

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

  const filtered = useMemo(() =>
    search
      ? contacts.filter(c => c.name.toLowerCase().includes(search.toLowerCase()))
      : contacts,
    [contacts, search]
  );

  const handleContactPress = useCallback((id: string) => {
    navigation.navigate('ContactDetails', { contactId: id });
  }, [navigation]);

  const handleEditPress = useCallback((id: string) => {
    navigation.navigate('EditContact', { contactId: id });
  }, [navigation]);

  const handleCallPress = useCallback((contact: Contact) => {
    navigation.navigate('Dialing', {
      personaKey: 'friend',
      situation: {
        id: 'custom',
        label: contact.situation || 'Just wanted to hear your voice',
        emoji: '📞',
      },
      moodKey: (contact.mood?.toLowerCase() || 'calm') as any,
      callType: 'listen',
      contactId: contact.id,
      voiceId: contact.voice_id || undefined,
      contactName: contact.name,
    });
  }, [navigation]);

  const handleAddPress = useCallback(() => {
    navigation.navigate('ContactSetup');
  }, [navigation]);

  const handleMakeCall = useCallback(() => {
    navigation.navigate('Setup');
  }, [navigation]);

  const renderItem = useCallback(({ item, index }: { item: Contact; index: number }) => (
    <ContactRow
      id={item.id}
      name={item.name}
      relation={item.relation}
      isFavorite={item.is_favorite}
      isLast={index === filtered.length - 1}
      onPress={() => handleContactPress(item.id)}
      onEditPress={() => handleEditPress(item.id)}
      onCallPress={() => handleCallPress(item)}
    />
  ), [filtered.length, handleContactPress, handleEditPress, handleCallPress]);

  const keyExtractor = useCallback((item: Contact) => item.id, []);

  // Make Call card shown at top of list
  const ListHeader = useCallback(() => {
    if (loading) {
      return <>{[1,2,3,4,5,6].map(i => <SkeletonContactRow key={i} />)}</>;
    }
    return (
      <>
        {/* Make Call card */}
        <TouchableOpacity
          style={[S.makeCallCard, { backgroundColor: T.answerGreen }]}
          onPress={handleMakeCall}
          activeOpacity={0.85}
          accessibilityLabel="Make a call"
          accessibilityRole="button"
        >
          <View style={[S.makeCallIconBox, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
            <Icon name={ICONS.call} size={22} color="#FFF" />
          </View>
          <View style={S.makeCallInfo}>
            <Text style={S.makeCallTitle}>Make a Call</Text>
            <Text style={S.makeCallSub}>Start an AI conversation</Text>
          </View>
          <Icon name={ICONS.forward} size={18} color="rgba(255,255,255,0.7)" />
        </TouchableOpacity>

        {/* Section header */}
        {contacts.length > 0 && (
          <View style={[S.sectionHeader, { backgroundColor: T.bg }]}>
            <Text style={[S.sectionLabel, { color: T.textMuted }]}>
              CONTACTS ({filtered.length})
            </Text>
          </View>
        )}
      </>
    );
  }, [loading, contacts.length, filtered.length, T, handleMakeCall]);

  const ListEmpty = useCallback(() => {
    if (loading) return null;
    if (isOffline) return <OfflineState onRetry={loadContacts} />;
    return (
      <EmptyState
        emoji="👥"
        title={search ? t.noContactsFound : t.noContactsYet}
        message={search ? t.noResultsFor(search) : t.tapToAddContact}
        actionLabel={!search ? t.addContact : undefined}
        onAction={!search ? handleAddPress : undefined}
      />
    );
  }, [loading, isOffline, search, handleAddPress, t]);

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
        <Text style={[S.title, { color: T.textPrimary }]}>{t.contacts}</Text>
        <View style={[S.searchBar, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <Icon name={ICONS.search} size={16} color={T.textMuted} />
          <TextInput
            style={[S.searchInput, { color: T.textPrimary }]}
            placeholder={t.searchContacts}
            placeholderTextColor={T.textMuted}
            value={search}
            onChangeText={setSearch}
            returnKeyType="search"
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={HIT_SLOP}
              accessibilityLabel={t.cancel}
            >
              <Icon name={ICONS.close} size={16} color={T.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* List */}
      <FlatList
        data={filtered}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        contentContainerStyle={[
          S.listContent,
          { backgroundColor: T.navBg },
        ]}
        showsVerticalScrollIndicator={false}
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

      {/* FAB — Add Contact */}
      <TouchableOpacity
        style={[
          S.fab,
          {
            backgroundColor: T.navBg,
            borderColor: T.answerGreen,
            ...SHADOW.md,
          },
        ]}
        onPress={handleAddPress}
        activeOpacity={0.85}
        accessibilityLabel={t.addContact}
        accessibilityRole="button"
      >
        <Icon name={ICONS.add} size={22} color={T.answerGreen} />
        <Text style={[S.fabLabel, { color: T.answerGreen }]}>{t.addContact}</Text>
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
            accessibilityLabel={t.home}
            accessibilityRole="button"
          >
            <Icon name={ICONS.homeOutline} size={22} color={T.navInactive} />
            <Text style={[S.navLabel, { color: T.navInactive }]}>{t.home}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={S.navItem}
            accessibilityLabel={t.contacts}
            accessibilityRole="button"
          >
            <Icon name={ICONS.contacts} size={22} color={T.answerGreen} />
            <Text style={[S.navLabel, { color: T.answerGreen }]}>{t.contacts}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const NAV_BOTTOM = NAV_H + SPACING.md;
const FAB_H = rs(46);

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
  searchInput: { flex: 1, fontSize: FONT.md, padding: 0 },

  // Make Call card
  makeCallCard: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.xl,
    marginTop: SPACING.lg,
    marginBottom: SPACING.xs,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    elevation: 4,
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  makeCallIconBox: {
    width: rw(44),
    height: rw(44),
    borderRadius: rw(22),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  makeCallInfo: { flex: 1, minWidth: 0 },
  makeCallTitle: {
    color: '#FFF',
    fontSize: FONT.md,
    fontWeight: '600',
  },
  makeCallSub: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: FONT.sm,
    marginTop: rs(2),
  },

  // Section header
  sectionHeader: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.lg,
    paddingBottom: rs(6),
  },
  sectionLabel: {
    fontSize: FONT.xs,
    fontWeight: '700',
    letterSpacing: 0.8,
  },

  // List
  listContent: { flexGrow: 1, paddingBottom: FAB_H + NAV_BOTTOM + SPACING.xl },

  // FAB — pill shape for Add Contact
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    bottom: NAV_BOTTOM,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    height: FAB_H,
    paddingHorizontal: SPACING.lg,
    borderRadius: FAB_H / 2,
    borderWidth: 1.5,
    elevation: 4,
  },
  fabLabel: {
    fontSize: FONT.sm,
    fontWeight: '600',
  },

  // Bottom Nav
  navWrapper: { borderTopWidth: 1 },
  nav: { flexDirection: 'row', height: NAV_H },
  navItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: rs(2) },
  navLabel: { fontSize: rs(10), fontWeight: '600' },
});