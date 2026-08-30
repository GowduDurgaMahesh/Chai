import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { MOODS, SITUATIONS, CALL_TYPES, CallTypeKey, Situation } from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';
import { supabase } from '../services/supabase';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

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

  useEffect(() => { loadContacts(); }, []);

  const loadContacts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('contacts').select('*')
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
      <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color={T.blue} style={styles.loader} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={HIT_SLOP}
          style={styles.headerBtn}
        >
          <Text style={[styles.closeBtn, { color: T.blue }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>New Call</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('ContactSetup')}
          hitSlop={HIT_SLOP}
          style={styles.headerBtn}
        >
          <Text style={[styles.addBtn, { color: T.blue }]}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* WHO'S CALLING */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>WHO'S CALLING</Text>

        {contacts.length === 0 ? (
          <TouchableOpacity
            style={[styles.emptyCard, { backgroundColor: T.surface, borderColor: T.blue }]}
            onPress={() => navigation.navigate('ContactSetup')}
            activeOpacity={0.8}
          >
            <Text style={styles.emptyEmoji}>➕</Text>
            <Text style={[styles.emptyTitle, { color: T.blue }]}>Add Your First Contact</Text>
            <Text style={[styles.emptySub, { color: T.textSecondary }]}>
              Upload their voice for realistic calls
            </Text>
          </TouchableOpacity>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.hScrollContent}
            decelerationRate="fast"
          >
            {contacts.map(contact => {
              const isSelected = selectedContact?.id === contact.id;
              const color = getAvatarColor(contact.name);
              return (
                <TouchableOpacity
                  key={contact.id}
                  style={[
                    styles.contactCard,
                    { backgroundColor: T.surface },
                    isSelected && {
                      backgroundColor: T.controlBgActive,
                      borderColor: T.blue,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => {
                    setSelectedContact(contact);
                    if (contact.mood) setSelectedMood(contact.mood.toLowerCase() as any);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[styles.contactAvatar, { backgroundColor: color }]}>
                    <Text style={styles.contactAvatarText}>
                      {contact.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text
                    style={[styles.contactName, { color: isSelected ? T.blue : T.textPrimary }]}
                    numberOfLines={1}
                  >
                    {contact.name}
                  </Text>
                  <Text style={[styles.contactRelation, { color: T.textSecondary }]} numberOfLines={1}>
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
            <TouchableOpacity
              style={[styles.addCard, { backgroundColor: T.surface, borderColor: T.divider }]}
              onPress={() => navigation.navigate('ContactSetup')}
              activeOpacity={0.8}
            >
              <Text style={[styles.addCardIcon, { color: T.blue }]}>➕</Text>
              <Text style={[styles.addCardText, { color: T.blue }]}>New</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* SITUATION */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>SITUATION</Text>
        <View style={styles.situationGrid}>
          {SITUATIONS.map(situation => {
            const isSelected = selectedSituation.id === situation.id;
            return (
              <TouchableOpacity
                key={situation.id}
                style={[
                  styles.situationChip,
                  { backgroundColor: T.surface },
                  isSelected && {
                    backgroundColor: T.controlBgActive,
                    borderColor: T.blue,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => setSelectedSituation(situation)}
                activeOpacity={0.8}
              >
                <Text style={styles.situationEmoji}>{situation.emoji}</Text>
                <Text
                  style={[styles.situationText, { color: isSelected ? T.blue : T.textPrimary }]}
                  numberOfLines={1}
                >
                  {situation.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* MOOD */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>MOOD</Text>
        <View style={styles.chipWrap}>
          {Object.values(MOODS).map(mood => {
            const isSelected = selectedMood === mood.key;
            return (
              <TouchableOpacity
                key={mood.key}
                style={[
                  styles.moodChip,
                  { backgroundColor: T.surface },
                  isSelected && {
                    backgroundColor: T.controlBgActive,
                    borderColor: T.blue,
                    borderWidth: 1.5,
                  },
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

        {/* CALL TYPE */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>CALL TYPE</Text>
        <View style={styles.callTypeRow}>
          {(Object.entries(CALL_TYPES) as [CallTypeKey, typeof CALL_TYPES[CallTypeKey]][]).map(
            ([key, ct]) => {
              const isSelected = selectedCallType === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.callTypeCard,
                    { backgroundColor: T.surface },
                    isSelected && {
                      backgroundColor: T.controlBgActive,
                      borderColor: T.blue,
                      borderWidth: 1.5,
                    },
                  ]}
                  onPress={() => setSelectedCallType(key)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.callTypeEmoji}>{ct.emoji}</Text>
                  <Text
                    style={[styles.callTypeLabel, { color: isSelected ? T.blue : T.textPrimary }]}
                    numberOfLines={1}
                  >
                    {ct.label}
                  </Text>
                  <Text
                    style={[styles.callTypeDesc, { color: T.textSecondary }]}
                    numberOfLines={2}
                  >
                    {ct.description}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>

        <View style={styles.bottomSpacer} />
      </ScrollView>

      {/* Call Button */}
      <SafeAreaView
        edges={['bottom']}
        style={[styles.callButtonWrapper, { backgroundColor: T.bg, borderTopColor: T.divider }]}
      >
        <View style={styles.callButtonRow}>
          {selectedContact && (
            <View style={[
              styles.callerPreview,
              { backgroundColor: getAvatarColor(selectedContact.name) },
            ]}>
              <Text style={styles.callerPreviewText}>
                {selectedContact.name.charAt(0)}
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={[styles.callButton, { backgroundColor: T.answerGreen }]}
            onPress={handleStartCall}
            activeOpacity={0.85}
          >
            <Text style={styles.callButtonIcon}>📞</Text>
            <Text style={styles.callButtonText} numberOfLines={1}>
              {selectedContact ? `Call ${selectedContact.name}` : 'Add Contact First'}
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.md,
    borderBottomWidth: 1,
  },
  headerBtn: { minWidth: TOUCH.sm, alignItems: 'center' },
  closeBtn: { fontSize: FONT.xl, fontWeight: '400' },
  headerTitle: { fontSize: FONT.lg, fontWeight: '500' },
  addBtn: { fontSize: FONT.md, fontWeight: '600' },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: SPACING.lg,
  },
  sectionTitle: {
    fontSize: FONT.xs,
    fontWeight: '600',
    letterSpacing: 1.2,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.xl,
    paddingBottom: SPACING.sm,
  },
  emptyCard: {
    marginHorizontal: SPACING.xl,
    padding: SPACING.xxl,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  emptyEmoji: { fontSize: rw(36) },
  emptyTitle: { fontSize: FONT.md, fontWeight: '600' },
  emptySub: { fontSize: FONT.sm, textAlign: 'center' },
  hScrollContent: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.sm,
    gap: SPACING.sm,
  },
  contactCard: {
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    width: rw(96),
    gap: rs(6),
  },
  contactAvatar: {
    width: rw(56),
    height: rw(56),
    borderRadius: rw(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactAvatarText: { color: '#FFF', fontSize: FONT.xl, fontWeight: '400' },
  contactName: { fontSize: FONT.sm, fontWeight: '500', textAlign: 'center', width: '100%' },
  contactRelation: { fontSize: FONT.xs, textAlign: 'center' },
  voiceBadge: { paddingHorizontal: SPACING.sm, paddingVertical: rs(2), borderRadius: RADIUS.sm },
  voiceBadgeText: { color: '#FFF', fontSize: FONT.xs },
  addCard: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    width: rw(80),
    borderWidth: 1.5,
    borderStyle: 'dashed',
    gap: rs(6),
    minHeight: rw(100),
  },
  addCardIcon: { fontSize: FONT.xxl },
  addCardText: { fontSize: FONT.xs, fontWeight: '500' },
  situationGrid: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  situationChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md,
    gap: SPACING.sm,
    minHeight: TOUCH.md,
  },
  situationEmoji: { fontSize: FONT.lg, flexShrink: 0 },
  situationText: { fontSize: FONT.sm, flex: 1 },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  moodChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill,
    minHeight: TOUCH.sm,
  },
  moodEmoji: { fontSize: FONT.md },
  moodLabel: { fontSize: FONT.sm, fontWeight: '500' },
  callTypeRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.lg,
    gap: SPACING.md,
  },
  callTypeCard: {
    flex: 1,
    padding: SPACING.lg,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    gap: rs(6),
    minHeight: rw(120),
    justifyContent: 'center',
  },
  callTypeEmoji: { fontSize: rw(28) },
  callTypeLabel: { fontSize: FONT.sm, fontWeight: '600', textAlign: 'center' },
  callTypeDesc: { fontSize: FONT.xs, textAlign: 'center', lineHeight: rs(16) },
  bottomSpacer: { height: rw(100) },
  callButtonWrapper: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
    borderTopWidth: 1,
  },
  callButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  callerPreview: {
    width: rw(44),
    height: rw(44),
    borderRadius: rw(22),
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  callerPreviewText: { color: '#FFF', fontSize: FONT.lg, fontWeight: '400' },
  callButton: {
    flex: 1,
    borderRadius: RADIUS.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.md,
    gap: SPACING.sm,
    elevation: 4,
    minHeight: TOUCH.lg,
  },
  callButtonIcon: { fontSize: FONT.lg },
  callButtonText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600', flexShrink: 1 },
});