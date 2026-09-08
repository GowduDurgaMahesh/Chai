import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, Alert, ActivityIndicator,
  Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as DocumentPicker from 'expo-document-picker';
import { RootStackParamList } from '../navigation/AppNavigator';
import { useTheme, getAvatarColor } from '../constants/theme';
import { cloneVoice } from '../services/elevenlabs';
import { supabase } from '../services/supabase';
import { Input, Chip, Icon, ICONS } from '../components/ui';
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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const shakeAnim = useRef(new Animated.Value(0)).current;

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

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!name.trim() || name.trim().length < 2)
      e.name = 'Contact name must be at least 2 characters';
    if (!selectedMood) e.mood = 'Please select a mood';
    if (!selectedRelation) e.relation = 'Please select a relation';
    return e;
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
      Alert.alert('Error', 'Could not pick file. Please try again.');
    }
  };

  const handleSave = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); shake(); return; }
    setErrors({});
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
      Alert.alert(
        'Contact Updated',
        `${name} has been updated successfully.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update contact. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${name}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            try {
              await supabase.from('contacts').delete().eq('id', contactId);
              navigation.goBack();
              navigation.goBack();
            } catch {
              Alert.alert('Error', 'Could not delete contact. Please try again.');
            }
          },
        },
      ]
    );
  };

  const avatarColor = getAvatarColor(name);

  if (fetching) {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <ActivityIndicator style={S.loader} color={T.answerGreen} size="large" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
      <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />

      {/* Header */}
      <View style={[S.header, { borderBottomColor: T.divider }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={HIT_SLOP}>
          <Icon name={ICONS.back} size={22} color={T.blue} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Edit Contact</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* Avatar */}
        <View style={S.avatarSection}>
          <View style={[S.avatar, { backgroundColor: avatarColor }]}>
            <Text style={S.avatarText}>{name ? name.charAt(0).toUpperCase() : '?'}</Text>
          </View>
        </View>

        <Animated.View style={[S.form, { transform: [{ translateX: shakeAnim }] }]}>

          {/* Name */}
          <Input
            label="CONTACT NAME"
            value={name}
            onChangeText={v => { setName(v); setErrors(p => ({ ...p, name: '' })); }}
            placeholder="Contact name..."
            autoCapitalize="words"
            returnKeyType="next"
            error={errors.name}
          />

          {/* Phone */}
          <Input
            label="PHONE NUMBER (OPTIONAL)"
            value={phone}
            onChangeText={setPhone}
            placeholder="For reference only"
            keyboardType="phone-pad"
            maxLength={20}
          />

          {/* Voice File */}
          <View>
            <Text style={[S.fieldLabel, { color: T.textSecondary }]}>VOICE FILE</Text>
            <Text style={[S.fieldSub, { color: T.textMuted }]}>
              {existingVoiceId
                ? 'Voice already cloned. Upload new file to replace.'
                : 'Upload 30–60 sec audio for voice cloning'}
            </Text>
            <TouchableOpacity
              style={[
                S.uploadBtn,
                {
                  backgroundColor: T.surface,
                  borderColor: voiceFile
                    ? T.answerGreen
                    : existingVoiceId ? T.blue : T.divider,
                },
              ]}
              onPress={pickVoiceFile}
              activeOpacity={0.8}
              accessibilityLabel="Upload voice file"
              accessibilityRole="button"
            >
              <View style={[S.uploadIconBox, {
                backgroundColor: voiceFile
                  ? T.answerGreen + '18'
                  : existingVoiceId ? T.blue + '18' : T.surface,
              }]}>
                <Icon
                  name={voiceFile ? ICONS.check : existingVoiceId ? ICONS.mic2 : ICONS.upload}
                  size={20}
                  color={voiceFile ? T.answerGreen : existingVoiceId ? T.blue : T.textSecondary}
                />
              </View>
              <View style={S.uploadInfo}>
                <Text style={[S.uploadTitle, { color: T.textPrimary }]} numberOfLines={1}>
                  {voiceFile ? voiceFile.name : existingVoiceId ? 'Voice cloned' : 'Upload Voice File'}
                </Text>
                <Text style={[S.uploadSub, { color: T.textSecondary }]}>
                  {voiceFile ? 'Tap to change file' : 'MP3, M4A, WAV · Max 10MB'}
                </Text>
              </View>
              <Icon name={ICONS.forward} size={18} color={T.textMuted} />
            </TouchableOpacity>
          </View>

          {/* Situation */}
          <Input
            label="SITUATION"
            value={situation}
            onChangeText={t => setSituation(t.slice(0, 60))}
            placeholder="Why are they calling? (max 60 chars)"
            multiline
            numberOfLines={2}
            maxLength={60}
          />

          {/* Mood */}
          <View>
            <Text style={[S.fieldLabel, { color: T.textSecondary }]}>MOOD</Text>
            {errors.mood ? (
              <Text style={[S.errorText, { color: T.endRed }]}>{errors.mood}</Text>
            ) : null}
            <View style={S.chipGrid}>
              {MOODS.map(mood => (
                <Chip
                  key={mood}
                  label={mood}
                  selected={selectedMood === mood}
                  onPress={() => {
                    setSelectedMood(mood);
                    setErrors(p => ({ ...p, mood: '' }));
                  }}
                />
              ))}
            </View>
          </View>

          {/* Relation */}
          <View>
            <Text style={[S.fieldLabel, { color: T.textSecondary }]}>RELATION</Text>
            {errors.relation ? (
              <Text style={[S.errorText, { color: T.endRed }]}>{errors.relation}</Text>
            ) : null}
            <View style={S.chipGrid}>
              {RELATIONS.map(rel => (
                <Chip
                  key={rel}
                  label={rel}
                  selected={selectedRelation === rel}
                  onPress={() => {
                    setSelectedRelation(rel);
                    setErrors(p => ({ ...p, relation: '' }));
                  }}
                />
              ))}
            </View>
          </View>

          {/* Delete */}
          <View style={S.deleteSection}>
            <TouchableOpacity
              style={[S.deleteBtn, { borderColor: T.endRed }]}
              onPress={handleDelete}
              activeOpacity={0.8}
              accessibilityLabel="Delete contact"
              accessibilityRole="button"
            >
              <Icon name={ICONS.delete} size={18} color={T.endRed} />
              <Text style={[S.deleteBtnText, { color: T.endRed }]}>Delete Contact</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>

        <View style={S.bottomSpacer} />
      </ScrollView>

      {/* Bottom buttons */}
      <View style={[S.bottomBar, { backgroundColor: T.bg, borderTopColor: T.divider }]}>
        <TouchableOpacity
          style={[S.cancelBtn, { borderColor: T.divider }]}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Text style={[S.cancelText, { color: T.textSecondary }]}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[S.submitBtn, { backgroundColor: T.answerGreen }, loading && S.disabled]}
          onPress={handleSave}
          activeOpacity={0.85}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <Text style={S.submitText}>
              {voiceFile ? 'Save & Clone Voice' : 'Save Changes'}
            </Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerTitle: { fontSize: FONT.lg, fontWeight: '600' },
  scroll: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.sm },
  avatarSection: { alignItems: 'center', paddingVertical: SPACING.xl },
  avatar: {
    width: rw(80), height: rw(80), borderRadius: rw(40),
    alignItems: 'center', justifyContent: 'center', elevation: 4,
  },
  avatarText: { color: '#FFF', fontSize: FONT.xxxl, fontWeight: '300' },
  form: { gap: SPACING.lg },
  fieldLabel: { fontSize: FONT.xs, fontWeight: '600', letterSpacing: 1.2, marginBottom: SPACING.xs },
  fieldSub: { fontSize: FONT.xs, marginBottom: SPACING.sm },
  errorText: { fontSize: FONT.xs, marginBottom: SPACING.sm },
  uploadBtn: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: RADIUS.md, borderWidth: 1.5,
    padding: SPACING.md, gap: SPACING.md, minHeight: TOUCH.lg,
  },
  uploadIconBox: {
    width: rw(40), height: rw(40), borderRadius: RADIUS.sm,
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  uploadInfo: { flex: 1, minWidth: 0 },
  uploadTitle: { fontSize: FONT.md, fontWeight: '500' },
  uploadSub: { fontSize: FONT.xs, marginTop: rs(2) },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.xs },
  deleteSection: { marginTop: SPACING.xl },
  deleteBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, borderRadius: RADIUS.md, borderWidth: 1.5,
    paddingVertical: SPACING.md, minHeight: TOUCH.md,
  },
  deleteBtnText: { fontSize: FONT.md, fontWeight: '500' },
  bottomSpacer: { height: rw(100) },
  bottomBar: {
    flexDirection: 'row', paddingHorizontal: SPACING.xl,
    paddingBottom: SPACING.xl, paddingTop: SPACING.lg, borderTopWidth: 1, gap: SPACING.md,
  },
  cancelBtn: {
    flex: 1, borderRadius: RADIUS.pill, paddingVertical: SPACING.md,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, minHeight: TOUCH.lg,
  },
  cancelText: { fontSize: FONT.md, fontWeight: '500' },
  submitBtn: {
    flex: 2, borderRadius: RADIUS.pill, paddingVertical: SPACING.md,
    alignItems: 'center', justifyContent: 'center', elevation: 4, minHeight: TOUCH.lg,
  },
  submitText: { color: '#FFFFFF', fontSize: FONT.md, fontWeight: '600' },
  disabled: { opacity: 0.65 },
});