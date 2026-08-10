import React, { useState, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, TextInput,
  Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as DocumentPicker from 'expo-document-picker';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { cloneVoice } from '../services/elevenlabs';
import { supabase } from '../services/supabase';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

type EditContactNav = NativeStackNavigationProp<RootStackParamList, 'EditContact'>;
type EditContactRoute = RouteProp<RootStackParamList, 'EditContact'>;

const MOODS = ['Happy', 'Sad', 'Calm', 'Excited', 'Worried', 'Playful', 'Serious', 'Warm'];
const RELATIONS = ['Parent', 'Sibling', 'Friend', 'Partner', 'Relative', 'Coworker', 'Stranger'];

export default function EditContactScreen() {
  const navigation = useNavigation<EditContactNav>();
  const route = useRoute<EditContactRoute>();
  const { contactId } = route.params;
  const T = useTheme();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [situation, setSituation] = useState('');
  const [selectedMood, setSelectedMood] = useState('');
  const [selectedRelation, setSelectedRelation] = useState('');
  const [voiceFile, setVoiceFile] = useState<any>(null);
  const [existingVoiceId, setExistingVoiceId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);

  useEffect(() => { loadContact(); }, [contactId]);

  const loadContact = async () => {
    try {
      const { data, error } = await supabase
        .from('contacts').select('*').eq('id', contactId).single();
      if (!error && data) {
        setName(data.name || '');
        setPhone(data.phone || '');
        setSituation(data.situation || '');
        setSelectedMood(data.mood || '');
        setSelectedRelation(data.relation || '');
        setExistingVoiceId(data.voice_id || null);
      }
    } catch (err) {
      console.log('[EditContact] Load error:', err);
    } finally {
      setFetching(false);
    }
  };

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
    } catch {
      Alert.alert('Error', 'Could not pick file.');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('Missing', 'Please enter a contact name.'); return; }
    if (!selectedMood) { Alert.alert('Missing', 'Please select a mood.'); return; }
    if (!selectedRelation) { Alert.alert('Missing', 'Please select a relation.'); return; }

    setLoading(true);
    try {
      let voiceId = existingVoiceId;
      if (voiceFile) {
        voiceId = await cloneVoice(name, voiceFile.uri, `Voice of ${name}, ${selectedRelation}`);
      }
      const { error } = await supabase
        .from('contacts')
        .update({
          name: name.trim(),
          phone: phone.trim() || null,
          relation: selectedRelation,
          mood: selectedMood,
          situation: situation.trim(),
          voice_id: voiceId,
        })
        .eq('id', contactId);
      if (error) throw error;
      Alert.alert('✅ Contact Updated', `${name} has been updated.`, [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update contact.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete Contact', `Are you sure you want to delete ${name}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          try {
            await supabase.from('contacts').delete().eq('id', contactId);
            navigation.goBack();
            navigation.goBack();
          } catch { Alert.alert('Error', 'Could not delete contact.'); }
        },
      },
    ]);
  };

  const avatarColor = getAvatarColor(name);

  if (fetching) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <ActivityIndicator style={styles.loader} color={T.answerGreen} size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={HIT_SLOP}>
          <Text style={[styles.backBtn, { color: T.blue }]}>← Back</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Edit Contact</Text>
        <View style={styles.headerRight} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
            <Text style={styles.avatarText}>
              {name ? name.charAt(0).toUpperCase() : '?'}
            </Text>
          </View>
        </View>

        {/* Name */}
        <Text style={[styles.label, { color: T.textSecondary }]}>CONTACT NAME</Text>
        <View style={[styles.inputWrapper, { backgroundColor: T.surface, borderColor: T.divider }]}>
          <TextInput
            style={[styles.input, { color: T.textPrimary }]}
            placeholder="Contact name..."
            placeholderTextColor={T.textMuted}
            value={name}
            onChangeText={setName}
            maxLength={40}
          />
        </View>

        {/* Phone */}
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

        {/* Voice File */}
        <Text style={[styles.label, { color: T.textSecondary }]}>VOICE FILE</Text>
        <Text style={[styles.labelSub, { color: T.textMuted }]}>
          {existingVoiceId
            ? 'Voice already cloned. Upload new file to replace.'
            : 'Upload 30–60 sec audio for voice cloning'}
        </Text>
        <TouchableOpacity
          style={[
            styles.uploadBtn,
            {
              backgroundColor: T.surface,
              borderColor: voiceFile ? T.answerGreen : existingVoiceId ? T.blue : T.divider,
            },
          ]}
          onPress={pickVoiceFile}
          activeOpacity={0.8}
        >
          <Text style={styles.uploadIcon}>
            {voiceFile ? '✅' : existingVoiceId ? '🎤' : '🎵'}
          </Text>
          <View style={styles.uploadInfo}>
            <Text style={[styles.uploadTitle, { color: T.textPrimary }]} numberOfLines={1}>
              {voiceFile ? voiceFile.name : existingVoiceId ? 'Voice cloned ✓' : 'Upload Voice File'}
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
            placeholder="Why are they calling? (max 60 chars)"
            placeholderTextColor={T.textMuted}
            value={situation}
            onChangeText={t => setSituation(t.slice(0, 60))}
            multiline
            numberOfLines={2}
            maxLength={60}
            textAlignVertical="top"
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
                  {
                    backgroundColor: isSelected ? T.controlBgActive : T.surface,
                    borderColor: isSelected ? T.blue : T.divider,
                  },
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
                  {
                    backgroundColor: isSelected ? T.controlBgActive : T.surface,
                    borderColor: isSelected ? T.blue : T.divider,
                  },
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

        {/* Delete */}
        <View style={styles.deleteSection}>
          <TouchableOpacity
            style={[styles.deleteBtn, { borderColor: T.endRed }]}
            onPress={handleDelete}
            activeOpacity={0.8}
          >
            <Text style={[styles.deleteBtnText, { color: T.endRed }]}>🗑️ Delete Contact</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.bottomSpacer} />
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
          style={[styles.submitBtn, { backgroundColor: T.answerGreen }, loading && styles.disabled]}
          onPress={handleSave}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={styles.submitText}>
              {voiceFile ? 'Save & Clone Voice' : 'Save Changes'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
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
  backBtn: { fontSize: FONT.md, fontWeight: '500' },
  headerTitle: { fontSize: FONT.lg, fontWeight: '600' },
  headerRight: { width: rw(60) },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.sm,
  },
  avatarSection: { alignItems: 'center', paddingVertical: SPACING.xl },
  avatar: {
    width: rw(80),
    height: rw(80),
    borderRadius: rw(40),
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  avatarText: { color: '#FFF', fontSize: FONT.xxxl, fontWeight: '300' },
  label: {
    fontSize: FONT.xs,
    fontWeight: '600',
    letterSpacing: 1.2,
    marginTop: SPACING.xl,
    marginBottom: SPACING.sm,
  },
  labelSub: { fontSize: FONT.xs, marginBottom: SPACING.sm, lineHeight: rs(18) },
  inputWrapper: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: rs(4),
  },
  input: {
    fontSize: FONT.md,
    paddingVertical: SPACING.md,
    minHeight: TOUCH.md,
  },
  inputMulti: {
    fontSize: FONT.md,
    paddingVertical: SPACING.md,
    minHeight: rw(70),
  },
  charCount: { fontSize: FONT.xs, textAlign: 'right', paddingBottom: SPACING.sm },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    padding: SPACING.lg,
    gap: SPACING.md,
    minHeight: TOUCH.lg,
  },
  uploadIcon: { fontSize: rw(28) },
  uploadInfo: { flex: 1, minWidth: 0 },
  uploadTitle: { fontSize: FONT.md, fontWeight: '500' },
  uploadSub: { fontSize: FONT.xs, marginTop: rs(2) },
  uploadArrow: { fontSize: FONT.xxl, flexShrink: 0 },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  chip: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    minHeight: TOUCH.sm,
    justifyContent: 'center',
  },
  chipText: { fontSize: FONT.sm, fontWeight: '500' },
  deleteSection: { marginTop: SPACING.xxxl, marginBottom: SPACING.lg },
  deleteBtn: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    minHeight: TOUCH.md,
    justifyContent: 'center',
  },
  deleteBtnText: { fontSize: FONT.md, fontWeight: '500' },
  bottomSpacer: { height: rw(100) },
  bottomBar: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl,
    paddingTop: SPACING.lg,
    borderTopWidth: 1,
    gap: SPACING.md,
  },
  cancelBtn: {
    flex: 1,
    borderRadius: RADIUS.pill,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    minHeight: TOUCH.lg,
  },
  cancelText: { fontSize: FONT.md, fontWeight: '500' },
  submitBtn: {
    flex: 2,
    borderRadius: RADIUS.pill,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    minHeight: TOUCH.lg,
  },
  submitText: { color: '#FFFFFF', fontSize: FONT.md, fontWeight: '600' },
  disabled: { opacity: 0.65 },
});