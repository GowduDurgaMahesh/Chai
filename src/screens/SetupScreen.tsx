import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { PERSONAS, MOODS, SITUATIONS, CALL_TYPES, PersonaKey, CallTypeKey, Situation } from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';

type SetupNav = NativeStackNavigationProp<RootStackParamList, 'Setup'>;

export default function SetupScreen() {
  const navigation = useNavigation<SetupNav>();
  const T = useTheme();
  const [selectedPersona, setSelectedPersona] = useState<PersonaKey>('friend');
  const [selectedSituation, setSelectedSituation] = useState<Situation>(SITUATIONS[0]);
  const [selectedMood, setSelectedMood] = useState<keyof typeof MOODS>('calm');
  const [selectedCallType, setSelectedCallType] = useState<CallTypeKey>('listen');

  const handleStartCall = () => {
    navigation.navigate('Dialing', {
      personaKey: selectedPersona,
      situation: selectedSituation,
      moodKey: selectedMood,
      callType: selectedCallType,
    });
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle={T.bg === '#FFFFFF' ? 'dark-content' : 'light-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backBtn, { color: T.blue }]}>✕</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>New Call</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Settings' as any)}>
          <Text style={[styles.settingsBtn, { color: T.blue }]}>⚙️</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Who's calling */}
        <Text style={[styles.sectionTitle, { color: T.textSecondary }]}>WHO'S CALLING</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
          {Object.values(PERSONAS).map((persona) => {
            const isSelected = selectedPersona === persona.key;
            return (
              <TouchableOpacity
                key={persona.key}
                style={[
                  styles.personaCard,
                  { backgroundColor: T.surface },
                  isSelected && { backgroundColor: T.controlBgActive, borderColor: T.blue, borderWidth: 2 },
                ]}
                onPress={() => setSelectedPersona(persona.key)}
                activeOpacity={0.8}
              >
                <View style={[styles.personaAvatar, { backgroundColor: getAvatarColor(persona.name) }]}>
                  <Text style={styles.personaEmoji}>{persona.emoji}</Text>
                </View>
                <Text style={[styles.personaName, { color: isSelected ? T.blue : T.textPrimary }]}>
                  {persona.name}
                </Text>
                <Text style={[styles.personaLabel, { color: T.textSecondary }]}>{persona.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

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
          <View style={[styles.callerPreview, { backgroundColor: getAvatarColor(PERSONAS[selectedPersona].name) }]}>
            <Text style={styles.callerPreviewText}>{PERSONAS[selectedPersona].name.charAt(0)}</Text>
          </View>
          <TouchableOpacity style={[styles.callButton, { backgroundColor: T.answerGreen }]} onPress={handleStartCall} activeOpacity={0.85}>
            <Text style={styles.callButtonIcon}>📞</Text>
            <Text style={styles.callButtonText}>Call {PERSONAS[selectedPersona].name}</Text>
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
  settingsBtn: { fontSize: 20 },
  scrollContent: { paddingBottom: 20 },
  sectionTitle: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  hScroll: { paddingHorizontal: 16, paddingBottom: 8 },
  personaCard: { alignItems: 'center', marginHorizontal: 6, padding: 12, borderRadius: 16, width: 88 },
  personaAvatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  personaEmoji: { fontSize: 24 },
  personaName: { fontSize: 13, fontWeight: '500', textAlign: 'center' },
  personaLabel: { fontSize: 11, textAlign: 'center', marginTop: 2 },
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