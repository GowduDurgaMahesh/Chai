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
import { Icon, ICONS } from '../components/ui';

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

  const buildCallParams = () => {
    const situation: Situation = {
      id: 'custom',
      label: selectedContact?.situation || selectedSituation.label,
      emoji: '📞',
    };
    return {
      personaKey: 'friend' as const,
      situation,
      moodKey: selectedMood as any,
      callType: selectedCallType,
      contactId: selectedContact?.id,
      voiceId: selectedContact?.voice_id || undefined,
      contactName: selectedContact?.name,
    };
  };

  const handleStartCall = () => {
    if (!selectedContact) {
      navigation.navigate('ContactSetup');
      return;
    }
    navigation.navigate('Dialing', buildCallParams());
  };

  const handleSimulateIncoming = () => {
    if (!selectedContact) {
      navigation.navigate('ContactSetup');
      return;
    }
    navigation.navigate('IncomingCall', buildCallParams());
  };

  if (loading) {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color={T.answerGreen} style={S.loader} />
      </SafeAreaView>
    );
  }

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
      <View style={[S.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={HIT_SLOP}
          style={S.headerBtn}
          accessibilityLabel="Close"
        >
          <Icon name={ICONS.close} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>New Call</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('ContactSetup')}
          hitSlop={HIT_SLOP}
          style={S.headerBtn}
          accessibilityLabel="Add contact"
        >
          <Text style={[S.addBtn, { color: T.blue }]}>+ Add</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* WHO'S CALLING */}
        <Text style={[S.sectionTitle, { color: T.textSecondary }]}>WHO'S CALLING</Text>

        {contacts.length === 0 ? (
          <TouchableOpacity
            style={[S.emptyCard, { backgroundColor: T.surface, borderColor: T.blue }]}
            onPress={() => navigation.navigate('ContactSetup')}
            activeOpacity={0.8}
          >
            <Icon name={ICONS.add} size={32} color={T.blue} />
            <Text style={[S.emptyTitle, { color: T.blue }]}>Add Your First Contact</Text>
            <Text style={[S.emptySub, { color: T.textSecondary }]}>
              Upload their voice for realistic calls
            </Text>
          </TouchableOpacity>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={S.hScrollContent}
            decelerationRate="fast"
          >
            {contacts.map(contact => {
              const isSelected = selectedContact?.id === contact.id;
              const color = getAvatarColor(contact.name);
              return (
                <TouchableOpacity
                  key={contact.id}
                  style={[
                    S.contactCard,
                    { backgroundColor: T.surface },
                    isSelected && {
                      backgroundColor: T.answerGreen + '12',
                      borderColor: T.answerGreen,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => {
                    setSelectedContact(contact);
                    if (contact.mood) setSelectedMood(contact.mood.toLowerCase() as any);
                  }}
                  activeOpacity={0.8}
                >
                  <View style={[S.contactAvatar, { backgroundColor: color }]}>
                    <Text style={S.contactAvatarText}>
                      {contact.name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text
                    style={[S.contactName, { color: isSelected ? T.answerGreen : T.textPrimary }]}
                    numberOfLines={1}
                  >
                    {contact.name}
                  </Text>
                  <Text style={[S.contactRelation, { color: T.textSecondary }]} numberOfLines={1}>
                    {contact.relation}
                  </Text>
                  {contact.voice_id && (
                    <View style={[S.voiceBadge, { backgroundColor: T.answerGreen + '20', borderColor: T.answerGreen + '40' }]}>
                      <Icon name={ICONS.mic2} size={10} color={T.answerGreen} />
                      <Text style={[S.voiceBadgeText, { color: T.answerGreen }]}>Voice</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={[S.addCard, { backgroundColor: T.surface, borderColor: T.divider }]}
              onPress={() => navigation.navigate('ContactSetup')}
              activeOpacity={0.8}
            >
              <Icon name={ICONS.add} size={24} color={T.blue} />
              <Text style={[S.addCardText, { color: T.blue }]}>New</Text>
            </TouchableOpacity>
          </ScrollView>
        )}

        {/* SITUATION */}
        <Text style={[S.sectionTitle, { color: T.textSecondary }]}>SITUATION</Text>
        <View style={S.situationGrid}>
          {SITUATIONS.map(situation => {
            const isSelected = selectedSituation.id === situation.id;
            return (
              <TouchableOpacity
                key={situation.id}
                style={[
                  S.situationChip,
                  { backgroundColor: T.surface, borderColor: T.divider },
                  isSelected && {
                    backgroundColor: T.answerGreen + '12',
                    borderColor: T.answerGreen,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => setSelectedSituation(situation)}
                activeOpacity={0.8}
              >
                <Text style={S.situationEmoji}>{situation.emoji}</Text>
                <Text
                  style={[S.situationText, { color: isSelected ? T.answerGreen : T.textPrimary }]}
                  numberOfLines={1}
                >
                  {situation.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* MOOD */}
        <Text style={[S.sectionTitle, { color: T.textSecondary }]}>MOOD</Text>
        <View style={S.chipWrap}>
          {Object.values(MOODS).map(mood => {
            const isSelected = selectedMood === mood.key;
            return (
              <TouchableOpacity
                key={mood.key}
                style={[
                  S.moodChip,
                  { backgroundColor: T.surface, borderColor: T.divider },
                  isSelected && {
                    backgroundColor: T.answerGreen + '12',
                    borderColor: T.answerGreen,
                    borderWidth: 1.5,
                  },
                ]}
                onPress={() => setSelectedMood(mood.key as keyof typeof MOODS)}
                activeOpacity={0.8}
              >
                <Text style={S.moodEmoji}>{mood.emoji}</Text>
                <Text style={[S.moodLabel, { color: isSelected ? T.answerGreen : T.textPrimary }]}>
                  {mood.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* CALL TYPE */}
        <Text style={[S.sectionTitle, { color: T.textSecondary }]}>CALL TYPE</Text>
        <View style={S.callTypeRow}>
          {(Object.entries(CALL_TYPES) as [CallTypeKey, typeof CALL_TYPES[CallTypeKey]][]).map(
            ([key, ct]) => {
              const isSelected = selectedCallType === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[
                    S.callTypeCard,
                    { backgroundColor: T.surface, borderColor: T.divider },
                    isSelected && {
                      backgroundColor: T.answerGreen + '12',
                      borderColor: T.answerGreen,
                      borderWidth: 1.5,
                    },
                  ]}
                  onPress={() => setSelectedCallType(key)}
                  activeOpacity={0.8}
                >
                  <Text style={S.callTypeEmoji}>{ct.emoji}</Text>
                  <Text
                    style={[S.callTypeLabel, { color: isSelected ? T.answerGreen : T.textPrimary }]}
                    numberOfLines={1}
                  >
                    {ct.label}
                  </Text>
                  <Text
                    style={[S.callTypeDesc, { color: T.textSecondary }]}
                    numberOfLines={2}
                  >
                    {ct.description}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>

        <View style={S.bottomSpacer} />
      </ScrollView>

      {/* Bottom Call Buttons */}
      <SafeAreaView
        edges={['bottom']}
        style={[S.callButtonWrapper, { backgroundColor: T.bg, borderTopColor: T.divider }]}
      >
        {/* Main call button */}
        <View style={S.callButtonRow}>
          {selectedContact && (
            <View style={[
              S.callerPreview,
              { backgroundColor: getAvatarColor(selectedContact.name) },
            ]}>
              <Text style={S.callerPreviewText}>
                {selectedContact.name.charAt(0)}
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={[S.callButton, { backgroundColor: T.answerGreen }]}
            onPress={handleStartCall}
            activeOpacity={0.85}
            accessibilityLabel={selectedContact ? `Call ${selectedContact.name}` : 'Add Contact First'}
            accessibilityRole="button"
          >
            <Icon name={ICONS.call} size={18} color="#FFF" />
            <Text style={S.callButtonText} numberOfLines={1}>
              {selectedContact ? `Call ${selectedContact.name}` : 'Add Contact First'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Simulate Incoming Call — secondary action */}
        {selectedContact && (
          <TouchableOpacity
            style={[S.incomingBtn, { borderColor: T.divider, backgroundColor: T.surface }]}
            onPress={handleSimulateIncoming}
            activeOpacity={0.8}
            accessibilityLabel="Simulate incoming call"
          >
            <Icon name={ICONS.callIncoming} size={15} color={T.textSecondary} />
            <Text style={[S.incomingBtnText, { color: T.textSecondary }]}>
              Simulate Incoming Call
            </Text>
          </TouchableOpacity>
        )}
      </SafeAreaView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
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
  headerBtn: { minWidth: TOUCH.sm, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.2 },
  addBtn: { fontSize: FONT.md, fontWeight: '600' },
  scrollContent: { flexGrow: 1, paddingBottom: SPACING.lg },
  sectionTitle: {
    fontSize: FONT.xs, fontWeight: '600', letterSpacing: 1.2,
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.xl, paddingBottom: SPACING.sm,
  },
  emptyCard: {
    marginHorizontal: SPACING.xl, padding: SPACING.xxl,
    borderRadius: RADIUS.lg, borderWidth: 1.5, borderStyle: 'dashed',
    alignItems: 'center', gap: SPACING.sm,
  },
  emptyTitle: { fontSize: FONT.md, fontWeight: '600' },
  emptySub: { fontSize: FONT.sm, textAlign: 'center' },
  hScrollContent: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm, gap: SPACING.sm },
  contactCard: {
    alignItems: 'center', padding: SPACING.md, borderRadius: RADIUS.lg,
    width: rw(96), gap: rs(6), borderWidth: 1, borderColor: 'transparent',
  },
  contactAvatar: {
    width: rw(56), height: rw(56), borderRadius: rw(28),
    alignItems: 'center', justifyContent: 'center',
  },
  contactAvatarText: { color: '#FFF', fontSize: FONT.xl, fontWeight: '400' },
  contactName: { fontSize: FONT.sm, fontWeight: '500', textAlign: 'center', width: '100%' },
  contactRelation: { fontSize: FONT.xs, textAlign: 'center' },
  voiceBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rs(3),
    paddingHorizontal: SPACING.sm, paddingVertical: rs(2),
    borderRadius: RADIUS.sm, borderWidth: 1,
  },
  voiceBadgeText: { fontSize: FONT.xs, fontWeight: '600' },
  addCard: {
    alignItems: 'center', justifyContent: 'center',
    padding: SPACING.md, borderRadius: RADIUS.lg,
    width: rw(80), borderWidth: 1.5, borderStyle: 'dashed',
    gap: rs(6), minHeight: rw(100),
  },
  addCardText: { fontSize: FONT.xs, fontWeight: '500' },
  situationGrid: { paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  situationChip: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.md, gap: SPACING.sm,
    minHeight: TOUCH.md, borderWidth: 1,
  },
  situationEmoji: { fontSize: FONT.lg, flexShrink: 0 },
  situationText: { fontSize: FONT.sm, flex: 1 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  moodChip: {
    flexDirection: 'row', alignItems: 'center', gap: rs(6),
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.pill, minHeight: TOUCH.sm, borderWidth: 1,
  },
  moodEmoji: { fontSize: FONT.md },
  moodLabel: { fontSize: FONT.sm, fontWeight: '500' },
  callTypeRow: { flexDirection: 'row', paddingHorizontal: SPACING.lg, gap: SPACING.md },
  callTypeCard: {
    flex: 1, padding: SPACING.lg, borderRadius: RADIUS.lg,
    alignItems: 'center', gap: rs(6),
    minHeight: rw(120), justifyContent: 'center', borderWidth: 1,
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
    gap: SPACING.sm,
  },
  callButtonRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  callerPreview: {
    width: rw(44), height: rw(44), borderRadius: rw(22),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  callerPreviewText: { color: '#FFF', fontSize: FONT.lg, fontWeight: '400' },
  callButton: {
    flex: 1, borderRadius: RADIUS.pill,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: SPACING.md, gap: SPACING.sm,
    elevation: 4, minHeight: TOUCH.lg,
  },
  callButtonText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600', flexShrink: 1 },
  incomingBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, height: TOUCH.md, borderRadius: RADIUS.pill, borderWidth: 1,
  },
  incomingBtnText: { fontSize: FONT.sm, fontWeight: '500' },
});