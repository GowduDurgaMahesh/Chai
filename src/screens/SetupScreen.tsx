import React, { useState, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, ActivityIndicator, Alert, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import {
  MOODS, SITUATIONS, CALL_TYPES, CallTypeKey, Situation,
  getMoodLabel, getSituationLabel, getCallTypeLabel, getCallTypeDescription,
} from '../constants/callConfig';
import { useTheme, getAvatarColor } from '../constants/theme';
import {
  getMyConnections, isCallable, getMyPlan, ConnectionProfile,
} from '../services/connections';
import { getAvatarPublicUrl } from '../services/profile';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { Icon, ICONS } from '../components/ui';
import { useConnectionStrings } from '../localization/connectionStrings';
import { useStrings } from '../localization/LocalizationContext';

type SetupNav = NativeStackNavigationProp<RootStackParamList, 'Setup'>;

export default function SetupScreen() {
  const navigation = useNavigation<SetupNav>();
  const T = useTheme();
  const t = useStrings();
  const c = useConnectionStrings();

  const [contacts, setContacts] = useState<ConnectionProfile[]>([]);
  const [selected, setSelected] = useState<ConnectionProfile | null>(null);
  const [selectedSituation, setSelectedSituation] = useState<Situation>(SITUATIONS[0]);
  const [selectedMood, setSelectedMood] = useState<keyof typeof MOODS>('calm');
  const [selectedCallType, setSelectedCallType] = useState<CallTypeKey>('listen');
  const [loading, setLoading] = useState(true);

  useFocusEffect(
    useCallback(() => {
      loadConnections();
    }, [])
  );

  const loadConnections = async () => {
    try {
      const all = await getMyConnections();
      // Only active connections can be called.
      const active = all.filter(row => row.status === 'active');
      setContacts(active);
      setSelected(prev => {
        if (prev) {
          const fresh = active.find(row => row.connection_id === prev.connection_id);
          if (fresh) return fresh;
        }
        return active[0] ?? null;
      });
    } catch (err) {
      console.log('Could not load connections:', err);
    } finally {
      setLoading(false);
    }
  };

  const notCallableReason = (row: ConnectionProfile | null): string | null => {
    if (!row) return null;
    if (!row.peer_voice_available) return c.cannotCallNoVoice;
    if (!row.peer_granted_me_voice) return c.cannotCallNoGrant;
    return null;
  };

  const handleStartCall = async () => {
    if (!selected) {
      navigation.navigate('Contacts');
      return;
    }
    const reason = notCallableReason(selected);
    if (reason) {
      Alert.alert(c.newCallTitle, reason);
      return;
    }
    const plan = await getMyPlan();
    navigation.navigate('Dialing', {
      personaKey: 'friend',
      situation: selectedSituation,
      moodKey: selectedMood,
      callType: selectedCallType,
      connectionId: selected.connection_id,
      contactName: selected.peer_name || c.unknownName,
      plan,
    });
  };

  if (loading) {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <ActivityIndicator size="large" color={T.answerGreen} style={S.loader} />
      </SafeAreaView>
    );
  }

  const selectedReason = notCallableReason(selected);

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
          accessibilityLabel={t.close}
        >
          <Icon name={ICONS.close} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{c.newCallTitle}</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('Contacts')}
          hitSlop={HIT_SLOP}
          style={S.headerBtn}
          accessibilityLabel={c.connectionsTitle}
        >
          <Text style={[S.addBtn, { color: T.blue }]}>{c.connectionsTitle}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {/* WHO'S CALLING */}
        <Text style={[S.sectionTitle, { color: T.textSecondary }]}>{c.whoIsCalling}</Text>

        {contacts.length === 0 ? (
          <TouchableOpacity
            style={[S.emptyCard, { backgroundColor: T.surface, borderColor: T.blue }]}
            onPress={() => navigation.navigate('Contacts')}
            activeOpacity={0.8}
          >
            <Icon name={ICONS.contactsOut} size={32} color={T.blue} />
            <Text style={[S.emptyTitle, { color: T.blue }]}>{c.setupNoConnections}</Text>
            <Text style={[S.emptySub, { color: T.textSecondary }]}>
              {c.setupNoConnectionsHint}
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
              const isSelected = selected?.connection_id === contact.connection_id;
              const name = contact.peer_name || c.unknownName;
              const color = getAvatarColor(name);
              const avatarUrl = getAvatarPublicUrl(contact.peer_avatar_path);
              const canCall = isCallable(contact);
              return (
                <TouchableOpacity
                  key={contact.connection_id}
                  style={[
                    S.contactCard,
                    { backgroundColor: T.surface },
                    isSelected && {
                      backgroundColor: T.answerGreen + '12',
                      borderColor: T.answerGreen,
                      borderWidth: 2,
                    },
                  ]}
                  onPress={() => setSelected(contact)}
                  activeOpacity={0.8}
                >
                  <View style={[S.contactAvatar, { backgroundColor: color }]}>
                    {avatarUrl ? (
                      <Image source={{ uri: avatarUrl }} style={S.contactAvatarImg} />
                    ) : (
                      <Text style={S.contactAvatarText}>
                        {name.charAt(0).toUpperCase()}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[S.contactName, { color: isSelected ? T.answerGreen : T.textPrimary }]}
                    numberOfLines={1}
                  >
                    {name}
                  </Text>
                  <Text style={[S.contactRelation, { color: T.textSecondary }]} numberOfLines={1}>
                    {canCall ? c.voiceGranted : contact.peer_granted_me_voice ? c.voiceUnavailable : c.voiceNotShared}
                  </Text>
                  {canCall && (
                    <View style={[S.voiceBadge, { backgroundColor: T.answerGreen + '20', borderColor: T.answerGreen + '40' }]}>
                      <Icon name={ICONS.mic2} size={10} color={T.answerGreen} />
                      <Text style={[S.voiceBadgeText, { color: T.answerGreen }]}>{c.voiceNeededBadge}</Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* SITUATION */}
        <Text style={[S.sectionTitle, { color: T.textSecondary }]}>{t.situationLabel}</Text>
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
                  {getSituationLabel(situation.id, t)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* MOOD */}
        <Text style={[S.sectionTitle, { color: T.textSecondary }]}>{t.moodSection}</Text>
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
                  {getMoodLabel(mood.key as keyof typeof MOODS, t)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* CALL TYPE */}
        <Text style={[S.sectionTitle, { color: T.textSecondary }]}>{t.callTypeSection}</Text>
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
                    {getCallTypeLabel(key, t)}
                  </Text>
                  <Text
                    style={[S.callTypeDesc, { color: T.textSecondary }]}
                    numberOfLines={2}
                  >
                    {getCallTypeDescription(key, t)}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>

        <View style={S.bottomSpacer} />
      </ScrollView>

      {/* Bottom Call Button */}
      <SafeAreaView
        edges={['bottom']}
        style={[S.callButtonWrapper, { backgroundColor: T.bg, borderTopColor: T.divider }]}
      >
        {selected && selectedReason ? (
          <Text style={[S.reasonText, { color: T.textSecondary }]}>{selectedReason}</Text>
        ) : null}
        <View style={S.callButtonRow}>
          {selected && (
            <View style={[
              S.callerPreview,
              { backgroundColor: getAvatarColor(selected.peer_name || c.unknownName) },
            ]}>
              <Text style={S.callerPreviewText}>
                {(selected.peer_name || '?').charAt(0).toUpperCase()}
              </Text>
            </View>
          )}
          <TouchableOpacity
            style={[
              S.callButton,
              { backgroundColor: selected && !selectedReason ? T.answerGreen : T.textMuted },
            ]}
            onPress={handleStartCall}
            activeOpacity={0.85}
            accessibilityLabel={selected ? `${t.call} ${selected.peer_name || c.unknownName}` : c.connectionsTitle}
            accessibilityRole="button"
          >
            <Icon name={ICONS.call} size={18} color="#FFF" />
            <Text style={S.callButtonText} numberOfLines={1}>
              {selected
                ? selectedReason ? c.voiceNotShared : `${t.call} ${selected.peer_name || c.unknownName}`
                : c.setupNoConnections}
            </Text>
          </TouchableOpacity>
        </View>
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
  addBtn: { fontSize: FONT.sm, fontWeight: '600' },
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
  emptyTitle: { fontSize: FONT.md, fontWeight: '600', textAlign: 'center' },
  emptySub: { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(19) },
  hScrollContent: { paddingHorizontal: SPACING.lg, paddingBottom: SPACING.sm, gap: SPACING.sm },
  contactCard: {
    alignItems: 'center', padding: SPACING.md, borderRadius: RADIUS.lg,
    width: rw(108), gap: rs(6), borderWidth: 1, borderColor: 'transparent',
  },
  contactAvatar: {
    width: rw(56), height: rw(56), borderRadius: rw(28),
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  contactAvatarImg: { width: '100%', height: '100%' },
  contactAvatarText: { color: '#FFF', fontSize: FONT.xl, fontWeight: '400' },
  contactName: { fontSize: FONT.sm, fontWeight: '500', textAlign: 'center', width: '100%' },
  contactRelation: { fontSize: FONT.xs, textAlign: 'center' },
  voiceBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rs(3),
    paddingHorizontal: SPACING.sm, paddingVertical: rs(2),
    borderRadius: RADIUS.sm, borderWidth: 1,
  },
  voiceBadgeText: { fontSize: FONT.xs, fontWeight: '600' },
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
  reasonText: { fontSize: FONT.xs, textAlign: 'center', lineHeight: rs(16) },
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
});
