import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar, TextInput,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { supabase } from '../services/supabase';
import { useTheme, getAvatarColor } from '../constants/theme';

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

  const sections: Record<string, any[]> = {};
  filtered.forEach(c => {
    const l = c.name[0].toUpperCase();
    if (!sections[l]) sections[l] = [];
    sections[l].push(c);
  });
  const letters = Object.keys(sections).sort();

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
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
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={[styles.clearIcon, { color: T.textMuted }]}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Contact List */}
      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingRight: 24 }}
      >
        {filtered.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>👥</Text>
            <Text style={[styles.emptyText, { color: T.textMuted }]}>
              {search ? 'No contacts found' : 'No contacts yet'}
            </Text>
            {!search && (
              <Text style={[styles.emptySubText, { color: T.textMuted }]}>
                Tap + to add your first contact
              </Text>
            )}
          </View>
        ) : (
          letters.map(letter => (
            <View key={letter}>
              <View style={[styles.letterHeader, { backgroundColor: T.bg }]}>
                <Text style={[styles.letterText, { color: T.textMuted }]}>{letter}</Text>
              </View>
              {sections[letter].map((contact, index, arr) => (
                <TouchableOpacity
                  key={contact.id}
                  style={[
                    styles.contactRow,
                    {
                      backgroundColor: T.navBg,
                      borderBottomColor: T.divider,
                    },
                    index === arr.length - 1 && { borderBottomWidth: 0 },
                  ]}
                  onPress={() => navigation.navigate('ContactDetails', { contactId: contact.id })}
                  activeOpacity={0.7}
                >
                  <View style={[styles.avatar, { backgroundColor: getAvatarColor(contact.name) }]}>
                    <Text style={styles.avatarText}>
                      {contact.name.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)}
                    </Text>
                  </View>
                  <View style={styles.contactInfo}>
                    <Text style={[styles.contactName, { color: T.textPrimary }]}>{contact.name}</Text>
                    <Text style={[styles.contactSub, { color: T.textMuted }]}>{contact.relation}</Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.editBtn, { backgroundColor: T.surface }]}
                    onPress={() => navigation.navigate('EditContact', { contactId: contact.id })}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.editIcon}>✏️</Text>
                  </TouchableOpacity>
                </TouchableOpacity>
              ))}
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* A-Z Index */}
      {letters.length > 0 && (
        <View style={styles.letterIndex}>
          {letters.map(l => (
            <Text key={l} style={[styles.letterIndexItem, { color: T.blue }]}>{l}</Text>
          ))}
        </View>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: T.answerGreen, shadowColor: T.answerGreen }]}
        onPress={() => navigation.navigate('ContactSetup')}
        activeOpacity={0.85}
      >
        <Text style={styles.fabIcon}>＋</Text>
      </TouchableOpacity>

      {/* Bottom Nav */}
      <View style={[styles.bottomNav, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
        <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('Home')}>
          <Text style={styles.navIcon}>🏠</Text>
          <Text style={[styles.navLabel, { color: T.navInactive }]}>Home</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.navItem}>
          <Text style={styles.navIcon}>👥</Text>
          <Text style={[styles.navLabel, { color: T.navActive }]}>Contacts</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 12,
  },
  title: { fontSize: 20, fontWeight: '600', letterSpacing: -0.3 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 10,
  },
  searchIcon: { fontSize: 15 },
  searchInput: { flex: 1, fontSize: 15, padding: 0 },
  clearIcon: { fontSize: 14 },
  scroll: { flex: 1 },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    gap: 8,
  },
  emptyIcon: { fontSize: 40 },
  emptyText: { fontSize: 15 },
  emptySubText: { fontSize: 13 },
  letterHeader: { paddingHorizontal: 20, paddingVertical: 6 },
  letterText: { fontSize: 12, fontWeight: '700' },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 14,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  avatarText: { color: '#FFF', fontSize: 14, fontWeight: '700', letterSpacing: 0.4 },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 15, fontWeight: '500' },
  contactSub: { fontSize: 13, marginTop: 1 },
  editBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editIcon: { fontSize: 14 },
  letterIndex: {
    position: 'absolute',
    right: 4,
    top: '30%',
    gap: 1,
  },
  letterIndexItem: { fontSize: 10, fontWeight: '700', paddingHorizontal: 4, paddingVertical: 1 },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 80,
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },
  fabIcon: { color: '#FFF', fontSize: 24, fontWeight: '300' },
  bottomNav: { flexDirection: 'row', borderTopWidth: 1, paddingBottom: 8, paddingTop: 8 },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: 4, gap: 2 },
  navIcon: { fontSize: 22 },
  navLabel: { fontSize: 11, fontWeight: '500' },
});