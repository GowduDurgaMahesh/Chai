import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar, TextInput,
  Alert, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { useTheme } from '../constants/theme';
import { cloneVoice } from '../services/elevenlabs';
import { supabase } from '../services/supabase';

const MOODS = ['Happy', 'Sad', 'Calm', 'Excited', 'Worried', 'Playful', 'Serious', 'Warm'];
const RELATIONS = ['Parent', 'Sibling', 'Friend', 'Partner', 'Relative', 'Coworker', 'Stranger'];

export default function ContactSetupScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [situation, setSituation] = useState('');
  const [selectedMood, setSelectedMood] = useState('');
  const [selectedRelation, setSelectedRelation] = useState('');
  const [voiceFile, setVoiceFile] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const pickVoiceFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        const file = result.assets[0];
        if (file.size && file.size > 10 * 1024 * 1024) {
          Alert.alert('File too large', 'Please upload a file under 10MB.');
          return;
        }
        setVoiceFile(file);
      }
    } catch (err) {
      Alert.alert('Error', 'Could not pick file.');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Missing', 'Please enter a contact name.');
      return;
    }
    if (!selectedMood) {
      Alert.alert('Missing', 'Please select a mood.');
      return;
    }
    if (!selectedRelation) {
      Alert.alert('Missing', 'Please select a relation.');
      return;
    }

    setLoading(true);
    try {
      let voiceId = null;

      if (voiceFile) {
        Alert.alert(
          'Cloning Voice',
          `Creating ${name}'s voice... This takes 30-60 seconds.`
        );
        voiceId = await cloneVoice(
          name,
          voiceFile.uri,
          `Voice of ${name}, ${selectedRelation}`
        );
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');

      const { error } = await supabase
        .from('contacts')
        .insert({
          user_id: user.id,
          name: name.trim(),
          phone: phone.trim() || null,
          relation: selectedRelation,
          mood: selectedMood,
          situation: situation.trim(),
          voice_id: voiceId,
        });

      if (error) throw error;

      Alert.alert(
        '✅ Contact Saved!',
        voiceId
          ? `${name}'s voice has been cloned successfully.`
          : `${name} saved. Add a voice file later for more realistic calls.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save contact.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={[styles.backBtn, { color: T.blue }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>New Contact</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Contact Name */}
        <Text style={[styles.label, { color: T.textSecondary }]}>CONTACT NAME</Text>
        <View style={[styles.inputWrapper, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <TextInput
            style={[styles.input, { color: T.textPrimary }]}
            placeholder="e.g. Priya, Rahul, Mom..."
            placeholderTextColor={T.textMuted}
            value={name}
            onChangeText={setName}
            maxLength={40}
          />
        </View>

        {/* Phone Number (optional) */}
        <Text style={[styles.label, { color: T.textSecondary }]}>PHONE NUMBER (OPTIONAL)</Text>
        <View style={[styles.inputWrapper, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <TextInput
            style={[styles.input, { color: T.textPrimary }]}
            placeholder="For reference only"
            placeholderTextColor={T.textMuted}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            maxLength={20}
          />
        </View>
        <Text style={[styles.labelSub, { color: T.textMuted, marginTop: -6 }]}>
          Not used for real calls — reference only
        </Text>

        {/* Voice File */}
        <Text style={[styles.label, { color: T.textSecondary }]}>VOICE FILE</Text>
        <Text style={[styles.labelSub, { color: T.textMuted }]}>
          Upload 30–60 sec audio of this person's voice for realistic cloning
        </Text>
        <TouchableOpacity
          style={[
            styles.uploadBtn,
            { backgroundColor: T.surface, borderColor: voiceFile ? T.answerGreen : T.divider },
          ]}
          onPress={pickVoiceFile}
          activeOpacity={0.8}
        >
          <Text style={styles.uploadIcon}>{voiceFile ? '✅' : '🎵'}</Text>
          <View style={styles.uploadInfo}>
            <Text style={[styles.uploadTitle, { color: T.textPrimary }]}>
              {voiceFile ? voiceFile.name : 'Upload Voice File'}
            </Text>
            <Text style={[styles.uploadSub, { color: T.textSecondary }]}>
              {voiceFile ? 'Tap to change' : 'MP3, M4A, WAV • Max 10MB'}
            </Text>
          </View>
          <Text style={[styles.uploadArrow, { color: T.textMuted }]}>›</Text>
        </TouchableOpacity>

        {/* Situation */}
        <Text style={[styles.label, { color: T.textSecondary }]}>SITUATION</Text>
        <View style={[styles.inputWrapper, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <TextInput
            style={[styles.inputMulti, { color: T.textPrimary }]}
            placeholder="Why are they calling? (max 60 characters)"
            placeholderTextColor={T.textMuted}
            value={situation}
            onChangeText={(t) => setSituation(t.slice(0, 60))}
            multiline
            numberOfLines={2}
            maxLength={60}
          />
          <Text style={[styles.charCount, { color: T.textMuted }]}>{situation.length}/60</Text>
        </View>

        {/* Mood */}
        <Text style={[styles.label, { color: T.textSecondary }]}>MOOD</Text>
        <View style={styles.chipGrid}>
          {MOODS.map(mood => {
            const isSelected = selectedMood === mood;
            return (
              <TouchableOpacity
                key={mood}
                style={[
                  styles.chip,
                  { backgroundColor: T.surface, borderColor: T.divider },
                  isSelected && { backgroundColor: T.controlBgActive, borderColor: T.blue },
                ]}
                onPress={() => setSelectedMood(mood)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipText, { color: isSelected ? T.blue : T.textPrimary }]}>
                  {mood}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Relation */}
        <Text style={[styles.label, { color: T.textSecondary }]}>RELATION</Text>
        <View style={styles.chipGrid}>
          {RELATIONS.map(rel => {
            const isSelected = selectedRelation === rel;
            return (
              <TouchableOpacity
                key={rel}
                style={[
                  styles.chip,
                  { backgroundColor: T.surface, borderColor: T.divider },
                  isSelected && { backgroundColor: T.controlBgActive, borderColor: T.blue },
                ]}
                onPress={() => setSelectedRelation(rel)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipText, { color: isSelected ? T.blue : T.textPrimary }]}>
                  {rel}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ height: 120 }} />
      </ScrollView>

      {/* Bottom buttons */}
      <View style={[styles.bottomBar, { backgroundColor: T.bg, borderTopColor: T.divider }]}>
        <TouchableOpacity
          style={[styles.cancelBtn, { borderColor: T.divider }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Text style={[styles.cancelText, { color: T.textSecondary }]}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.submitBtn, { backgroundColor: T.answerGreen }]}
          onPress={handleSave}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitText}>
              {voiceFile ? 'Save & Clone Voice' : 'Save Contact'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 16, borderBottomWidth: 1 },
  backBtn: { fontSize: 15, fontWeight: '500' },
  headerTitle: { fontSize: 18, fontWeight: '500' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 8 },
  label: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2, marginTop: 24, marginBottom: 6 },
  labelSub: { fontSize: 12, marginBottom: 10, lineHeight: 18 },
  inputWrapper: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 4 },
  input: { fontSize: 16, paddingVertical: 12 },
  inputMulti: { fontSize: 15, paddingVertical: 12, minHeight: 70, textAlignVertical: 'top' },
  charCount: { fontSize: 11, textAlign: 'right', paddingBottom: 8 },
  uploadBtn: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1.5, padding: 16, gap: 12 },
  uploadIcon: { fontSize: 28 },
  uploadInfo: { flex: 1 },
  uploadTitle: { fontSize: 15, fontWeight: '500' },
  uploadSub: { fontSize: 12, marginTop: 2 },
  uploadArrow: { fontSize: 22 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1 },
  chipText: { fontSize: 14, fontWeight: '500' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', paddingHorizontal: 20, paddingBottom: 36, paddingTop: 16, borderTopWidth: 1, gap: 12 },
  cancelBtn: { flex: 1, borderRadius: 28, paddingVertical: 14, alignItems: 'center', borderWidth: 1.5 },
  cancelText: { fontSize: 16, fontWeight: '500' },
  submitBtn: { flex: 2, borderRadius: 28, paddingVertical: 14, alignItems: 'center', elevation: 4 },
  submitText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});