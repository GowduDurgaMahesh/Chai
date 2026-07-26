import React, { useEffect, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
  StyleSheet, SafeAreaView, StatusBar, Alert,
} from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { supabase } from '../services/supabase';
import { useTheme, getAvatarColor } from '../constants/theme';

type ContactDetailsNav = NativeStackNavigationProp<RootStackParamList, 'ContactDetails'>;
type ContactDetailsRoute = RouteProp<RootStackParamList, 'ContactDetails'>;

interface CallRecord {
  id: string;
  created_at: string;
  duration: number;
  call_type: string;
}

export default function ContactDetailsScreen() {
  const navigation = useNavigation<ContactDetailsNav>();
  const route = useRoute<ContactDetailsRoute>();
  const { contactId } = route.params;
  const T = useTheme();

  const [contact, setContact] = useState<any>(null);
  const [callHistory, setCallHistory] = useState<CallRecord[]>([]);
  const [isFavorite, setIsFavorite] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadContact(); loadCallHistory(); }, [contactId]);

  const loadContact = async () => {
    try {
      const { data, error } = await supabase
        .from('contacts').select('*').eq('id', contactId).single();
      if (!error && data) setContact(data);
    } catch (err) {
      console.log('[ContactDetails] Load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadCallHistory = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from('call_history').select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      if (data) setCallHistory(data);
    } catch (err) {
      console.log('[ContactDetails] History error:', err);
    }
  };

  const handleCall = () => {
    if (!contact) return;
    navigation.navigate('Dialing', {
      personaKey: 'friend',
      situation: {
        id: 'custom',
        label: contact.situation || 'Just wanted to hear your voice',
        emoji: '📞',
      },
      moodKey: (contact.mood?.toLowerCase() || 'calm') as any,
      callType: 'listen',
      contactId: contact.id,
      voiceId: contact.voice_id || undefined,
      contactName: contact.name,
    });
  };

  const handleDelete = () => {
    Alert.alert('Delete Contact', `Are you sure you want to delete ${contact?.name}?`, [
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
    ]);
  };

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });

  const formatDuration = (secs: number) =>
    `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;

  const avatarColor = getAvatarColor(contact?.name || '');

  if (loading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
        <View style={styles.loading}>
          <Text style={[{ color: T.textSecondary, fontSize: 15 }]}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: T.bg }]}>
      <StatusBar barStyle="dark-content" backgroundColor={T.bg} />

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={[styles.backIcon, { color: T.textPrimary }]}>←</Text>
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: T.textPrimary }]}>Contact</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('EditContact', { contactId })}
          style={styles.editBtn}
        >
          <Text style={[styles.editText, { color: T.blue }]}>Edit</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>

        {/* Profile */}
        <View style={[styles.profileSection, { backgroundColor: T.navBg }]}>
          <View style={[styles.avatar, { backgroundColor: avatarColor }]}>
            <Text style={styles.avatarText}>
              {contact?.name?.charAt(0)?.toUpperCase() || '?'}
            </Text>
          </View>
          <Text style={[styles.contactName, { color: T.textPrimary }]}>
            {contact?.name || 'Unknown'}
          </Text>
          {contact?.phone && (
            <Text style={[styles.phoneNumber, { color: T.textSecondary }]}>{contact.phone}</Text>
          )}
          <View style={styles.badgeRow}>
            {contact?.relation && (
              <View style={[styles.badge, { backgroundColor: T.blue + '18' }]}>
                <Text style={[styles.badgeText, { color: T.blue }]}>{contact.relation}</Text>
              </View>
            )}
            {contact?.mood && (
              <View style={[styles.badge, { backgroundColor: T.answerGreen + '18' }]}>
                <Text style={[styles.badgeText, { color: T.answerGreen }]}>{contact.mood}</Text>
              </View>
            )}
            {contact?.voice_id && (
              <View style={[styles.badge, { backgroundColor: '#9C27B018' }]}>
                <Text style={[styles.badgeText, { color: '#9C27B0' }]}>🎤 Voice Cloned</Text>
              </View>
            )}
          </View>
        </View>

        {/* Actions */}
        <View style={[styles.actionsRow, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
          <TouchableOpacity style={styles.actionItem} onPress={handleCall} activeOpacity={0.8}>
            <View style={[styles.actionCircle, { backgroundColor: T.answerGreen }]}>
              <Text style={styles.actionIcon}>📞</Text>
            </View>
            <Text style={[styles.actionLabel, { color: T.textSecondary }]}>Call</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionItem} onPress={() => setIsFavorite(!isFavorite)} activeOpacity={0.8}>
            <View style={[styles.actionCircle, {
              backgroundColor: isFavorite ? '#FF6D00' : T.surface,
              borderWidth: isFavorite ? 0 : 1,
              borderColor: T.divider,
            }]}>
              <Text style={styles.actionIcon}>{isFavorite ? '⭐' : '☆'}</Text>
            </View>
            <Text style={[styles.actionLabel, { color: T.textSecondary }]}>
              {isFavorite ? 'Favorited' : 'Favorite'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionItem}
            onPress={() => navigation.navigate('EditContact', { contactId })}
            activeOpacity={0.8}
          >
            <View style={[styles.actionCircle, {
              backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider,
            }]}>
              <Text style={styles.actionIcon}>✏️</Text>
            </View>
            <Text style={[styles.actionLabel, { color: T.textSecondary }]}>Edit</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionItem} onPress={handleDelete} activeOpacity={0.8}>
            <View style={[styles.actionCircle, {
              backgroundColor: T.endRed + '15', borderWidth: 1, borderColor: T.endRed + '30',
            }]}>
              <Text style={styles.actionIcon}>🗑️</Text>
            </View>
            <Text style={[styles.actionLabel, { color: T.endRed }]}>Delete</Text>
          </TouchableOpacity>
        </View>

        {/* Details */}
        <View style={[styles.infoSection, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
          <Text style={[styles.sectionTitle, { color: T.textMuted }]}>DETAILS</Text>

          <View style={[styles.infoRow, { borderBottomColor: T.divider }]}>
            <Text style={[styles.infoLabel, { color: T.textSecondary }]}>Ringtone</Text>
            <Text style={[styles.infoValue, { color: T.textPrimary }]}>Default</Text>
          </View>

          {contact?.situation && (
            <View style={[styles.infoRow, { borderBottomColor: T.divider }]}>
              <Text style={[styles.infoLabel, { color: T.textSecondary }]}>Situation</Text>
              <Text style={[styles.infoValue, { color: T.textPrimary }]} numberOfLines={2}>
                {contact.situation}
              </Text>
            </View>
          )}

          <View style={[styles.infoRow, { borderBottomColor: T.divider }]}>
            <Text style={[styles.infoLabel, { color: T.textSecondary }]}>Total calls</Text>
            <Text style={[styles.infoValue, { color: T.textPrimary }]}>
              {contact?.call_count || 0}
            </Text>
          </View>

          {contact?.last_called_at && (
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: T.textSecondary }]}>Last called</Text>
              <Text style={[styles.infoValue, { color: T.textPrimary }]}>
                {formatDate(contact.last_called_at)}
              </Text>
            </View>
          )}
        </View>

        {/* Call History */}
        <View style={[styles.historySection, { backgroundColor: T.navBg, borderTopColor: T.divider }]}>
          <Text style={[styles.sectionTitle, { color: T.textMuted }]}>RECENT CALLS</Text>

          {callHistory.length === 0 ? (
            <View style={styles.emptyHistory}>
              <Text style={{ color: T.textMuted, fontSize: 14 }}>No calls yet</Text>
            </View>
          ) : (
            callHistory.map((record, index) => (
              <View
                key={record.id}
                style={[
                  styles.historyRow,
                  { borderBottomColor: T.divider },
                  index === callHistory.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <View style={[styles.historyIcon, { backgroundColor: T.answerGreen + '15' }]}>
                  <Text style={styles.historyIconText}>📞</Text>
                </View>
                <View style={styles.historyInfo}>
                  <Text style={[styles.historyType, { color: T.textPrimary }]}>
                    {record.call_type === 'listen' ? 'Listen Mode' : 'Two-Way Call'}
                  </Text>
                  <Text style={[styles.historyDate, { color: T.textMuted }]}>
                    {formatDate(record.created_at)}
                  </Text>
                </View>
                <Text style={[styles.historyDuration, { color: T.textSecondary }]}>
                  {formatDuration(record.duration)}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* Call Button */}
        <View style={styles.callBtnSection}>
          <TouchableOpacity
            style={[styles.callBtn, { backgroundColor: T.answerGreen }]}
            onPress={handleCall}
            activeOpacity={0.85}
          >
            <Text style={styles.callBtnIcon}>📞</Text>
            <Text style={styles.callBtnText}>Call {contact?.name}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1 },
  backBtn: { width: 40 },
  backIcon: { fontSize: 22 },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
  editBtn: { width: 40, alignItems: 'flex-end' },
  editText: { fontSize: 15, fontWeight: '500' },
  profileSection: { alignItems: 'center', paddingTop: 32, paddingBottom: 24, paddingHorizontal: 20, gap: 8 },
  avatar: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', elevation: 6, marginBottom: 4 },
  avatarText: { color: '#FFF', fontSize: 40, fontWeight: '300' },
  contactName: { fontSize: 26, fontWeight: '300', letterSpacing: -0.3 },
  phoneNumber: { fontSize: 15 },
  badgeRow: { flexDirection: 'row', gap: 8, marginTop: 4, flexWrap: 'wrap', justifyContent: 'center' },
  badge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  badgeText: { fontSize: 12, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 20, paddingHorizontal: 16, borderTopWidth: 1 },
  actionItem: { alignItems: 'center', gap: 6 },
  actionCircle: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  actionIcon: { fontSize: 22 },
  actionLabel: { fontSize: 11, fontWeight: '500' },
  infoSection: { borderTopWidth: 8, paddingTop: 8 },
  sectionTitle: { fontSize: 11, fontWeight: '600', letterSpacing: 0.9, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 6 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1 },
  infoLabel: { fontSize: 15 },
  infoValue: { fontSize: 15, maxWidth: '60%', textAlign: 'right' },
  historySection: { borderTopWidth: 8, paddingTop: 8 },
  emptyHistory: { paddingHorizontal: 20, paddingVertical: 24, alignItems: 'center' },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12, borderBottomWidth: 1, gap: 14 },
  historyIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  historyIconText: { fontSize: 18 },
  historyInfo: { flex: 1 },
  historyType: { fontSize: 14, fontWeight: '500' },
  historyDate: { fontSize: 12, marginTop: 2 },
  historyDuration: { fontSize: 14, fontWeight: '500' },
  callBtnSection: { paddingHorizontal: 24, paddingTop: 24 },
  callBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 54, borderRadius: 27, gap: 8, elevation: 4 },
  callBtnIcon: { fontSize: 18 },
  callBtnText: { color: '#FFF', fontSize: 16, fontWeight: '600' },
});