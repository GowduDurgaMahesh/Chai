import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar, TextInput,
  Alert, ActivityIndicator,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../constants/theme';
import { saveSettings, getSettings, signOut } from '../services/supabase';

const MOODS = ['Happy', 'Sad', 'Anger', 'Boring', 'Dull', 'Excited', 'Anxious', 'Calm'];
const RELATIONS = ['Parents', 'Siblings', 'Friends', 'Relatives', 'Heads', 'Coworker', 'Stranger', 'Partner'];

export default function SettingsScreen() {
  const navigation = useNavigation();
  const T = useTheme();

  const [contactName, setContactName] = useState('');
  const [situation, setSituation] = useState('');
  const [selectedMood, setSelectedMood] = useState('');
  const [selectedRelation, setSelectedRelation] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  // Load existing settings on mount
  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await getSettings();
      if (data) {
        setContactName(data.contact_name || '');
        setSituation(data.situation || '');
        setSelectedMood(data.mood || '');
        setSelectedRelation(data.relation || '');
      }
    } catch (err) {
      console.log('No existing settings');
    } finally {
      setFetching(false);
    }
  };

  const handleSubmit = async () => {
    if (!contactName.trim()) {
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
      await saveSettings({
        contact_name: contactName.trim(),
        situation: situation.trim(),
        mood: selectedMood,
        relation: selectedRelation,
      });
      Alert.alert('Saved!', 'Your settings have been saved.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to save settings.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await signOut();
          navigation.reset({ index: 0, routes: [{ name: 'Login' as never }] });
        }
      }
    ]);
  };

  if (fetching) {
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
          <Text style={[styles.backBtn, { color: T.blue }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Settings</Text>
        <TouchableOpacity onPress={handleSignOut}>
          <Text style={[styles.signOutBtn, { color: T.textRed }]}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Contact Name */}
        <Text style={[styles.label, { color: T.textSecondary }]}>CONTACT NAME</Text>
        <View style={[styles.inputWrapper, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <TextInput
            style={[styles.input, { color: T.textPrimary }]}
            placeholder="Enter name (e.g. Priya, Rahul...)"
            placeholderTextColor={T.textMuted}
            value={contactName}
            onChangeText={setContactName}
            maxLength={40}
          />
        </View>

        {/* Voice File */}
        <Text style={[styles.label, { color: T.textSecondary }]}>VOICE FILE</Text>
        <TouchableOpacity
          style={[styles.uploadBtn, { backgroundColor: T.surface, borderColor: T.divider }]}
          onPress={() => Alert.alert('Coming Soon', 'Voice file upload coming in next update.')}
          activeOpacity={0.8}
        >
          <Text style={styles.uploadIcon}>🎵</Text>
          <View style={styles.uploadInfo}>
            <Text style={[styles.uploadTitle, { color: T.textPrimary }]}>Upload Voice File</Text>
            <Text style={[styles.uploadSub, { color: T.textSecondary }]}>30–60 seconds • MP3 or M4A</Text>
          </View>
          <Text style={[styles.uploadArrow, { color: T.textMuted }]}>›</Text>
        </TouchableOpacity>

        {/* Situation */}
        <Text style={[styles.label, { color: T.textSecondary }]}>SITUATION</Text>
        <View style={[styles.inputWrapper, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <TextInput
            style={[styles.inputMulti, { color: T.textPrimary }]}
            placeholder="Describe the situation briefly... (max 60 characters)"
            placeholderTextColor={T.textMuted}
            value={situation}
            onChangeText={(t) => setSituation(t.slice(0, 60))}
            multiline
            numberOfLines={3}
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
          style={[styles.submitBtn, { backgroundColor: T.blue }]}
          onPress={handleSubmit}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitText}>Submit</Text>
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
  signOutBtn: { fontSize: 14, fontWeight: '500' },
  scrollContent: { paddingHorizontal: 20, paddingTop: 8 },
  label: { fontSize: 11, fontWeight: '600', letterSpacing: 1.2, marginTop: 24, marginBottom: 10 },
  inputWrapper: { borderRadius: 12, borderWidth: 1, paddingHorizontal: 16, paddingVertical: 4 },
  input: { fontSize: 16, paddingVertical: 12 },
  inputMulti: { fontSize: 15, paddingVertical: 12, minHeight: 80, textAlignVertical: 'top' },
  charCount: { fontSize: 11, textAlign: 'right', paddingBottom: 8 },
  uploadBtn: { flexDirection: 'row', alignItems: 'center', borderRadius: 12, borderWidth: 1, padding: 16, gap: 12 },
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