import React, { useEffect, useState, useCallback, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, StatusBar, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { getContactRingtone } from '../services/ringtone';
import { supabase } from '../services/supabase';
import { useTheme, getAvatarColor } from '../constants/theme';
import { SkeletonContactDetail, EmptyState, Icon, ICONS } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';

type ContactDetailsNav   = NativeStackNavigationProp<RootStackParamList, 'ContactDetails'>;
type ContactDetailsRoute = RouteProp<RootStackParamList, 'ContactDetails'>;

interface CallRecord {
  id: string;
  created_at: string;
  duration: number;
  call_type: string;
  status: string;
}

export default function ContactDetailsScreen() {
  const navigation = useNavigation<ContactDetailsNav>();
  const route      = useRoute<ContactDetailsRoute>();
  const { contactId } = route.params;
  const T = useTheme();

  const [contact, setContact]               = useState<any>(null);
  const [callHistory, setCallHistory]       = useState<CallRecord[]>([]);
  const [isFavorite, setIsFavorite]         = useState(false);
  const [loading, setLoading]               = useState(true);
  const [contactRingtoneName, setContactRingtoneName] = useState('Default');

  // ── Load on mount ────────────────────────────────────────────────────────────
  useEffect(() => {
    loadContact();
    loadCallHistory();
  }, [contactId]);

  // ── Refresh on focus (e.g. returning from EditContact or ContactRingtone) ────
  useEffect(() => {
    const unsub = navigation.addListener('focus', async () => {
      loadCallHistory();
      const rt = await getContactRingtone(contactId);
      setContactRingtoneName(rt ? rt.name : 'Default');
    });
    return unsub;
  }, [navigation, contactId]);

  const loadContact = async () => {
    try {
      const { data, error } = await supabase
        .from('contacts')
        .select('*')
        .eq('id', contactId)
        .single();
      if (!error && data) {
        setContact(data);
        setIsFavorite(data.is_favorite ?? false);
        const rt = await getContactRingtone(contactId);
        setContactRingtoneName(rt ? rt.name : 'Default');
      }
    } catch (err) {
      console.log('[ContactDetails] Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  // ── KEY FIX: filter by contact_id, not just user_id ──────────────────────────
  const loadCallHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase
        .from('call_history')
        .select('id, created_at, duration, call_type, status')
        .eq('user_id', user.id)
        .eq('contact_id', contactId)          // ← only this contact's calls
        .order('created_at', { ascending: false })
        .limit(20);
      if (!error && data) setCallHistory(data);
    } catch (err) {
      console.log('[ContactDetails] History error:', err);
    }
  };

  const handleCall = useCallback(() => {
    if (!contact) return;
    navigation.navigate('Dialing', {
      personaKey:  'friend',
      situation: {
        id:    'custom',
        label: contact.situation || 'Just wanted to hear your voice',
        emoji: '📞',
      },
      moodKey:     (contact.mood?.toLowerCase() || 'calm') as any,
      callType:    'listen',
      contactId:   contact.id,
      voiceId:     contact.voice_id || undefined,
      contactName: contact.name,
    });
  }, [contact, navigation]);

  const handleDelete = useCallback(() => {
    Alert.alert(
      'Delete Contact',
      `Are you sure you want to delete ${contact?.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', style: 'destructive',
          onPress: async () => {
            try {
              await supabase.from('contacts').delete().eq('id', contactId);
              navigation.goBack();
            } catch {
              Alert.alert('Error', 'Could not delete contact.');
            }
          },
        },
      ]
    );
  }, [contact?.name, contactId, navigation]);

  const handleToggleFavorite = async () => {
    const newVal = !isFavorite;
    setIsFavorite(newVal);
    try {
      await supabase
        .from('contacts')
        .update({ is_favorite: newVal })
        .eq('id', contactId);
    } catch {
      setIsFavorite(!newVal); // revert on failure
    }
  };

  const formatDate = useCallback((dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    }), []);

  const formatDuration = useCallback((secs: number) => {
    if (!secs) return '0:00';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }, []);

  const avatarColor = useMemo(() => getAvatarColor(contact?.name || ''), [contact?.name]);

  // ── Loading state ─────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView
        style={[S.container, { backgroundColor: T.bg }]}
        edges={['top', 'left', 'right']}
      >
        <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={S.backBtn} hitSlop={HIT_SLOP}>
            <Icon name={ICONS.back} size={22} color={T.textPrimary} />
          </TouchableOpacity>
          <Text style={[S.headerTitle, { color: T.textPrimary }]}>Contact</Text>
          <View style={S.backBtn} />
        </View>
        <ScrollView><SkeletonContactDetail /></ScrollView>
      </SafeAreaView>
    );
  }

  // ── Not found ─────────────────────────────────────────────────────────────────
  if (!contact) {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'bottom']}>
        <EmptyState
          emoji="👤"
          title="Contact not found"
          message="This contact may have been deleted."
          actionLabel="Go Back"
          onAction={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  // ── Main ──────────────────────────────────────────────────────────────────────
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
      <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={S.backBtn}
          hitSlop={HIT_SLOP}
          accessibilityLabel="Go back"
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>Contact</Text>
        <View style={S.backBtn} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
      >
        {/* Profile */}
        <View style={[S.profileSection, { backgroundColor: T.navBg }]}>
          <View style={[S.avatar, { backgroundColor: avatarColor }]}>
            <Text style={S.avatarText}>
              {contact.name?.charAt(0)?.toUpperCase() || '?'}
            </Text>
          </View>
          <Text style={[S.contactName, { color: T.textPrimary }]} numberOfLines={1}>
            {contact.name || 'Unknown'}
          </Text>
          {contact.phone ? (
            <Text style={[S.phoneNumber, { color: T.textSecondary }]}>{contact.phone}</Text>
          ) : null}
          <View style={S.badgeRow}>
            {contact.relation ? (
              <View style={[S.badge, { backgroundColor: T.blue + '18' }]}>
                <Text style={[S.badgeText, { color: T.blue }]}>{contact.relation}</Text>
              </View>
            ) : null}
            {contact.mood ? (
              <View style={[S.badge, { backgroundColor: T.answerGreen + '18' }]}>
                <Text style={[S.badgeText, { color: T.answerGreen }]}>{contact.mood}</Text>
              </View>
            ) : null}
            {contact.voice_id ? (
              <View style={[S.badge, { backgroundColor: '#9C27B018' }]}>
                <Text style={[S.badgeText, { color: '#9C27B0' }]}>Voice Cloned</Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Action buttons */}
        <View style={[S.actionsRow, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
          {/* Call */}
          <TouchableOpacity style={S.actionItem} onPress={handleCall} activeOpacity={0.8}>
            <View style={[S.actionCircle, { backgroundColor: T.answerGreen }]}>
              <Icon name={ICONS.call} size={22} color="#FFF" />
            </View>
            <Text style={[S.actionLabel, { color: T.textSecondary }]}>Call</Text>
          </TouchableOpacity>

          {/* Favorite */}
          <TouchableOpacity style={S.actionItem} onPress={handleToggleFavorite} activeOpacity={0.8}>
            <View style={[S.actionCircle, {
              backgroundColor: isFavorite ? '#FF6D00' : T.surface,
              borderWidth: isFavorite ? 0 : 1,
              borderColor: T.divider,
            }]}>
              <Icon
                name={isFavorite ? ICONS.favorite : ICONS.starOutline}
                size={22}
                color={isFavorite ? '#FFF' : T.textSecondary}
              />
            </View>
            <Text style={[S.actionLabel, { color: T.textSecondary }]}>
              {isFavorite ? 'Favorited' : 'Favorite'}
            </Text>
          </TouchableOpacity>

          {/* Edit */}
          <TouchableOpacity
            style={S.actionItem}
            onPress={() => navigation.navigate('EditContact', { contactId })}
            activeOpacity={0.8}
          >
            <View style={[S.actionCircle, {
              backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider,
            }]}>
              <Icon name={ICONS.edit} size={20} color={T.textSecondary} />
            </View>
            <Text style={[S.actionLabel, { color: T.textSecondary }]}>Edit</Text>
          </TouchableOpacity>

          {/* Delete */}
          <TouchableOpacity style={S.actionItem} onPress={handleDelete} activeOpacity={0.8}>
            <View style={[S.actionCircle, {
              backgroundColor: T.endRed + '15',
              borderWidth: 1, borderColor: T.endRed + '30',
            }]}>
              <Icon name={ICONS.delete} size={20} color={T.endRed} />
            </View>
            <Text style={[S.actionLabel, { color: T.endRed }]}>Delete</Text>
          </TouchableOpacity>
        </View>

        {/* Details */}
        <View style={[S.infoSection, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
          <Text style={[S.sectionTitle, { color: T.textMuted }]}>DETAILS</Text>

          {/* Ringtone */}
          <TouchableOpacity
            style={[S.infoRow, { borderBottomColor: T.divider }]}
            onPress={() => navigation.navigate('ContactRingtone', {
              contactId,
              contactName: contact.name,
            })}
            activeOpacity={0.7}
          >
            <Text style={[S.infoLabel, { color: T.textSecondary }]}>Ringtone</Text>
            <View style={S.infoValueRow}>
              <Text style={[S.infoValue, { color: T.textPrimary }]}>{contactRingtoneName}</Text>
              <Icon name={ICONS.forward} size={16} color={T.textMuted} />
            </View>
          </TouchableOpacity>

          {/* Situation */}
          {contact.situation ? (
            <View style={[S.infoRow, { borderBottomColor: T.divider }]}>
              <Text style={[S.infoLabel, { color: T.textSecondary }]}>Situation</Text>
              <Text style={[S.infoValue, { color: T.textPrimary }]} numberOfLines={2}>
                {contact.situation}
              </Text>
            </View>
          ) : null}

          {/* Total calls */}
          <View style={[S.infoRow, { borderBottomColor: T.divider }]}>
            <Text style={[S.infoLabel, { color: T.textSecondary }]}>Total calls</Text>
            <Text style={[S.infoValue, { color: T.textPrimary }]}>
              {callHistory.length > 0 ? callHistory.length : (contact.call_count || 0)}
            </Text>
          </View>

          {/* Last called */}
          {contact.last_called_at ? (
            <View style={S.infoRow}>
              <Text style={[S.infoLabel, { color: T.textSecondary }]}>Last called</Text>
              <Text style={[S.infoValue, { color: T.textPrimary }]}>
                {formatDate(contact.last_called_at)}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Call History */}
        <View style={[S.historySection, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
          <Text style={[S.sectionTitle, { color: T.textMuted }]}>RECENT CALLS</Text>

          {callHistory.length === 0 ? (
            <View style={S.emptyHistory}>
              <Text style={[S.emptyText, { color: T.textMuted }]}>No calls yet</Text>
            </View>
          ) : (
            callHistory.map((record, index) => {
              const isMissed    = record.status === 'missed';
              const isCancelled = record.status === 'cancelled';
              const iconColor   = isMissed ? T.endRed : T.answerGreen;
              const iconBg      = isMissed ? T.endRed + '15' : T.answerGreen + '15';
              const iconName    = isMissed ? ICONS.callMissed : ICONS.call;

              return (
                <View
                  key={record.id}
                  style={[
                    S.historyRow,
                    { borderBottomColor: T.divider },
                    index === callHistory.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <View style={[S.historyIcon, { backgroundColor: iconBg }]}>
                    <Icon name={iconName} size={16} color={iconColor} />
                  </View>
                  <View style={S.historyInfo}>
                    <Text style={[S.historyType, { color: T.textPrimary }]}>
                      {isMissed
                        ? 'Missed'
                        : isCancelled
                          ? 'Cancelled'
                          : record.call_type === 'listen' ? 'Listen Mode' : 'Two-Way Call'}
                    </Text>
                    <Text style={[S.historyDate, { color: T.textMuted }]}>
                      {formatDate(record.created_at)}
                    </Text>
                  </View>
                  <Text style={[S.historyDuration, { color: T.textSecondary }]}>
                    {isMissed || isCancelled ? '—' : formatDuration(record.duration)}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Call button */}
        <View style={S.callBtnSection}>
          <TouchableOpacity
            style={[S.callBtn, { backgroundColor: T.answerGreen }]}
            onPress={handleCall}
            activeOpacity={0.85}
            accessibilityLabel={`Call ${contact.name}`}
            accessibilityRole="button"
          >
            <Icon name={ICONS.call} size={20} color="#FFF" />
            <Text style={S.callBtnText} numberOfLines={1}>
              Call {contact.name}
            </Text>
          </TouchableOpacity>
        </View>

        <SafeAreaView edges={['bottom']} style={S.bottomPad} />
      </ScrollView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  backBtn: { width: TOUCH.sm, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2,
  },
  scrollContent: { flexGrow: 1 },

  // Profile
  profileSection: {
    alignItems: 'center', paddingTop: SPACING.xxxl,
    paddingBottom: SPACING.xl, paddingHorizontal: SPACING.xl, gap: SPACING.sm,
  },
  avatar: {
    width: rw(96), height: rw(96), borderRadius: rw(48),
    alignItems: 'center', justifyContent: 'center', elevation: 6, marginBottom: SPACING.xs,
  },
  avatarText: { color: '#FFF', fontSize: FONT.display, fontWeight: '300' },
  contactName: { fontSize: FONT.xxxl, fontWeight: '300', letterSpacing: -0.3, textAlign: 'center' },
  phoneNumber: { fontSize: FONT.md },
  badgeRow: {
    flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.xs,
    flexWrap: 'wrap', justifyContent: 'center',
  },
  badge: { paddingHorizontal: SPACING.md, paddingVertical: rs(4), borderRadius: RADIUS.md },
  badgeText: { fontSize: FONT.xs, fontWeight: '600' },

  // Actions
  actionsRow: {
    flexDirection: 'row', justifyContent: 'space-around',
    paddingVertical: SPACING.xl, paddingHorizontal: SPACING.lg, borderTopWidth: 1,
  },
  actionItem: { alignItems: 'center', gap: SPACING.sm, flex: 1 },
  actionCircle: {
    width: rw(52), height: rw(52), borderRadius: rw(26),
    alignItems: 'center', justifyContent: 'center', elevation: 2,
  },
  actionLabel: { fontSize: FONT.xs, fontWeight: '500', textAlign: 'center' },

  // Details
  infoSection: { borderTopWidth: SPACING.sm },
  sectionTitle: {
    fontSize: FONT.xs, fontWeight: '600', letterSpacing: 0.9,
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.md, paddingBottom: SPACING.sm,
  },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    borderBottomWidth: 1, minHeight: TOUCH.md, gap: SPACING.md,
  },
  infoLabel:    { fontSize: FONT.md, flexShrink: 0 },
  infoValue:    { fontSize: FONT.md, maxWidth: '55%', textAlign: 'right' },
  infoValueRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },

  // History
  historySection: { borderTopWidth: SPACING.sm },
  emptyHistory:   { paddingHorizontal: SPACING.xl, paddingVertical: SPACING.xl, alignItems: 'center' },
  emptyText:      { fontSize: FONT.sm },
  historyRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    borderBottomWidth: 1, gap: SPACING.md, minHeight: TOUCH.md,
  },
  historyIcon: {
    width: rw(40), height: rw(40), borderRadius: rw(20),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  historyInfo:     { flex: 1, minWidth: 0 },
  historyType:     { fontSize: FONT.sm, fontWeight: '500' },
  historyDate:     { fontSize: FONT.xs, marginTop: rs(2) },
  historyDuration: { fontSize: FONT.sm, fontWeight: '500', flexShrink: 0 },

  // Call button
  callBtnSection: { paddingHorizontal: SPACING.xl, paddingTop: SPACING.xl },
  callBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    minHeight: TOUCH.lg, borderRadius: RADIUS.pill, gap: SPACING.sm,
    elevation: 4, paddingHorizontal: SPACING.xl,
  },
  callBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  bottomPad:   { height: SPACING.xl },
});