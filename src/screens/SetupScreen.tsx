import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MOODS, SITUATIONS, CALL_TYPES, CallTypeKey, Situation } from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';
import { supabase } from '../services/supabase';

type SetupNav = NativeStackNavigationProp<RootStackParamList, 'Setup'>;

interface Contact {
  id: string;
  name: string;
  relation: string;
  mood: string;
  situation: string;
  voice_id: string | null;
}

export default function SetupScreen() {
  const navigation = useNavigation<SetupNav>();
  const T = useTheme();

  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [selectedSituation, setSelectedSituation] = useState<Situation>(SITUATIONS[0]);
  const [selectedMood, setSelectedMood] = useState<keyof typeof MOODS>('calm');
  const [selectedCallType, setSelectedCallType] = useState<CallTypeKey>('listen');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('contacts')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      if (data && data.length > 0) {
        setContacts(data);
        setSelectedContact(data[0]);
        if (data[0].mood) setSelectedMood(data[0].mood.toLowerCase() as any);
      }
    } catch (err) {
      console.log('Could not load contacts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartCall = () => {
    if (!selectedContact) {
      navigation.navigate('ContactSetup');
      return;
    }

    const situation: Situation = {
      id: 'custom',
      label: selectedContact.situation || selectedSituation.label,
      emoji: '📞',
    };

    navigation.navigate('Dialing', {
      personaKey: 'friend',
      situation,
      moodKey: selectedMood,
      callType: selectedCallType,
      contactId: selectedContact.id,
      voiceId: selectedContact.voice_id || undefined,
      contactName: selectedContact.name,
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
        <ActivityIndicator size="large" color={T.blue} style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle={T.bg === '#FFFFFF' ? 'dark-content' : 'light-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backBtn, { color: T.blue }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>New Call</Text>
        <TouchableOpacity onPress={() => navigation.navigate('ContactSetup')}>
          <Text style={[styles.addBtn, { color: T.blue }]}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Contacts */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>WHO'S CALLING</Text>

        {contacts.length === 0 ? (
          <TouchableOpacity
            style={[styles.emptyCard, { backgroundColor: T.surface, borderColor: T.blue }]}
            onPress={() => navigation.navigate('ContactSetup')}
          >
            <Text style={styles.emptyEmoji}>➕</Text>
            <Text style={[styles.emptyTitle, { color: T.blue }]}>Add Your First Contact</Text>
            <Text style={[styles.emptySub, { color: T.textSecondary }]}>
              Upload their voice for realistic calls
            </Text>
          </TouchableOpacity>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
            {contacts.map((contact) => {
              const isSelected = selectedContact?.id === contact.id;
              const color = getAvatarColor(contact.name);
              return (
                <TouchableOpacity
                  key={contact.id}
                  style={[
                    styles.contactCard,
                    { backgroundColor: T.surface },
                    isSelected && { backgroundColor: T.controlBgActive, borderColor: T.blue, borderWidth: 2 },
                  ]}
                  onPress={() => {
                    setSelectedContact(contact);
                    if (contact.mood) setSelectedMood(contact.mood.toLowerCase() as any);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.contactAvatar, { backgroundColor: color }]}>
                    <Text style={styles.contactAvatarText}>{contact.name.charAt(0).toUpperCase()}</Text>
                  </View>
                  <Text style={[styles.contactName, { color: isSelected ? T.blue : T.textPrimary }]}>
                    {contact.name}
                  </Text>
                  <Text style={[styles.contactRelation, { color: T.textSecondary }]}>
                    {contact.relation}
                  </Text>
                  {contact.voice_id && (
                    <View style={[styles.voiceBadge, { backgroundColor: T.answerGreen }]}>
                      <Text style={styles.voiceBadgeText}>🎤 Voice</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}

            {/* Add new contact card */}
            <TouchableOpacity
              style={[styles.addCard, { backgroundColor: T.surface, borderColor: T.divider }]}
              onPress={() => navigation.navigate('ContactSetup')}
            >
              <Text style={[styles.addCardIcon, { color: T.blue }]}>➕</Text>
              <Text style={[styles.addCardText, { color: T.blue }]}>New</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* Situation */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>SITUATION</Text>
        <View style={styles.situationGrid}>
          {SITUATIONS.map((situation) => {
            const isSelected = selectedSituation.id === situation.id;
            return (
              <TouchableOpacity
                key={situation.id}
                style={[
                  styles.situationChip,
                  { backgroundColor: T.surface },
                  isSelected && { backgroundColor: T.controlBgActive, borderColor: T.blue, borderWidth: 1.5 },
                ]}
                onPress={() => setSelectedSituation(situation)}
                activeOpacity={0.8}
              >
                <Text style={styles.situationEmoji}>{situation.emoji}</Text>
                <Text style={[styles.situationText, { color: isSelected ? T.blue : T.textPrimary }]}>
                  {situation.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Mood */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>MOOD</Text>
        <View style={styles.moodRow}>
          {Object.values(MOODS).map((mood) => {
            const isSelected = selectedMood === mood.key;
            return (
              <TouchableOpacity
                key={mood.key}
                style={[
                  styles.moodChip,
                  { backgroundColor: T.surface },
                  isSelected && { backgroundColor: T.controlBgActive, borderColor: T.blue, borderWidth: 1.5 },
                ]}
                onPress={() => setSelectedMood(mood.key as keyof typeof MOODS)}
                activeOpacity={0.8}
              >
                <Text style={styles.moodEmoji}>{mood.emoji}</Text>
                <Text style={[styles.moodLabel, { color: isSelected ? T.blue : T.textPrimary }]}>
                  {mood.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Call Type */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>CALL TYPE</Text>
        <View style={styles.callTypeRow}>
          {(Object.entries(CALL_TYPES) as [CallTypeKey, typeof CALL_TYPES[CallTypeKey]][]).map(([key, ct]) => {
            const isSelected = selectedCallType === key;
            return (
              <TouchableOpacity
                key={key}
                style={[
                  styles.callTypeCard,
                  { backgroundColor: T.surface },
                  isSelected && { backgroundColor: T.controlBgActive, borderColor: T.blue, borderWidth: 1.5 },
                ]}
                onPress={() => setSelectedCallType(key)}
                activeOpacity={0.8}
              >
                <Text style={styles.callTypeEmoji}>{ct.emoji}</Text>
                <Text style={[styles.callTypeLabel, { color: isSelected ? T.blue : T.textPrimary }]}>
                  {ct.label}
                </Text>
                <Text style={[styles.callTypeDesc, { color: T.textSecondary }]}>{ct.description}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Call button */}
      <View style={[styles.callButtonWrapper, { backgroundColor: T.bg, borderTopColor: T.divider }]}>
        <View style={styles.callButtonRow}>
          {selectedContact && (
            <View style={[styles.callerPreview, { backgroundColor: getAvatarColor(selectedContact.name) }]}>
              <Text style={styles.callerPreviewText}>{selectedContact.name.charAt(0)}</Text>
            </View>
          )}
          <TouchableOpacity
            style={[styles.callButton, { backgroundColor: T.answerGreen }]}
            onPress={handleStartCall}
            activeOpacity={0.85}
          >
            <Text style={styles.callButtonIcon}>📞</Text>
            <Text style={styles.callButtonText}>
              {selectedContact ? `Call ${selectedContact.name}` : 'Add Contact First'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  backBtn: { fontSize: 20, fontWeight: '400' },
  headerTitle: { fontSize: 18, fontWeight: '500' },
  addBtn: { fontSize: 15, fontWeight: '600' },
  scrollContent: { paddingBottom: 20 },
  sectionTitle: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  hScroll: { paddingHorizontal: 16, paddingBottom: 8 },
  emptyCard: { marginHorizontal: 20, padding: 24, borderRadius: 16, borderWidth: 1.5, borderStyle: 'dashed', alignItems: 'center', gap: 8 },
  emptyEmoji: { fontSize: 36 },
  emptyTitle: { fontSize: 16, fontWeight: '600' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  contactCard: { alignItems: 'center', marginHorizontal: 6, padding: 12, borderRadius: 16, width: 96, gap: 6 },
  contactAvatar: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' },
  contactAvatarText: { color: '#FFF', fontSize: 24, fontWeight: '400' },
  contactName: { fontSize: 13, fontWeight: '500', textAlign: 'center' },
  contactRelation: { fontSize: 11, textAlign: 'center' },
  voiceBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  voiceBadgeText: { color: '#FFF', fontSize: 10 },
  addCard: { alignItems: 'center', justifyContent: 'center', marginHorizontal: 6, padding: 12, borderRadius: 16, width: 80, borderWidth: 1.5, borderStyle: 'dashed', gap: 6 },
  addCardIcon: { fontSize: 24 },
  addCardText: { fontSize: 12, fontWeight: '500' },
  situationGrid: { paddingHorizontal: 16, gap: 8 },
  situationChip: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, gap: 10, marginBottom: 4 },
  situationEmoji: { fontSize: 18 },
  situationText: { fontSize: 14, flex: 1 },
  moodRow: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 8 },
  moodChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 8, paddingHorizontal: 14, borderRadius: 20 },
  moodEmoji: { fontSize: 16 },
  moodLabel: { fontSize: 13, fontWeight: '500' },
  callTypeRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 12 },
  callTypeCard: { flex: 1, padding: 16, borderRadius: 16, alignItems: 'center', gap: 6 },
  callTypeEmoji: { fontSize: 28 },
  callTypeLabel: { fontSize: 14, fontWeight: '600' },
  callTypeDesc: { fontSize: 11, textAlign: 'center' },
  callButtonWrapper: { position: 'absolute', bottom: 0, left: 0, right: 0, paddingHorizontal: 20, paddingBottom: 32, paddingTop: 12, borderTopWidth: 1 },
  callButtonRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  callerPreview: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  callerPreviewText: { color: '#FFF', fontSize: 18, fontWeight: '400' },
  callButton: { flex: 1, borderRadius: 28, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 14, gap: 8, elevation: 4 },
  callButtonIcon: { fontSize: 18 },
  callButtonText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});