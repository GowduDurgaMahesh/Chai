import React, { useCallback, useMemo, useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Image,
  StyleSheet, StatusBar, Alert, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp, useFocusEffect } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { getContactRingtone } from '../services/ringtone';
import {
  getConnection, getConnectionCallHistory, isCallable, getMyPlan,
  grantVoiceAccess, revokeVoiceAccess, requestVoiceAccess,
  respondConnection, cancelConnectionRequest,
  blockConnection, unblockConnection, removeConnection,
  ConnectionProfile, CallHistoryItem,
} from '../services/connections';
import { getAvatarPublicUrl } from '../services/profile';
import { useTheme, getAvatarColor } from '../constants/theme';
import { Icon, ICONS, Skeleton, ErrorState, EmptyState } from '../components/ui';
import { SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs } from '../constants/responsive';
import { useStrings, useLang, getLocaleTag } from '../localization/LocalizationContext';
import {
  useConnectionStrings, connectionActionError, callStatusLabel, isUnansweredCallStatus,
} from '../localization/connectionStrings';

type ContactDetailsNav   = NativeStackNavigationProp<RootStackParamList, 'ContactDetails'>;
type ContactDetailsRoute = RouteProp<RootStackParamList, 'ContactDetails'>;

export default function ContactDetailsScreen() {
  const navigation = useNavigation<ContactDetailsNav>();
  const route      = useRoute<ContactDetailsRoute>();
  const { connectionId } = route.params;
  const T = useTheme();
  const t = useStrings();
  const c = useConnectionStrings();
  const { lang } = useLang();
  const locale = getLocaleTag(lang);

  const [conn, setConn]                     = useState<ConnectionProfile | null>(null);
  const [history, setHistory]               = useState<CallHistoryItem[]>([]);
  const [ringtoneName, setRingtoneName]     = useState(t.defaultRingtone);
  const [loading, setLoading]               = useState(true);
  const [loadError, setLoadError]           = useState('');
  const [busy, setBusy]                     = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [row, rt, calls] = await Promise.all([
        getConnection(connectionId),
        getContactRingtone(connectionId),
        getConnectionCallHistory(connectionId, 20).catch(() => [] as CallHistoryItem[]),
      ]);
      setConn(row);
      setRingtoneName(rt ? rt.name : t.defaultRingtone);
      setHistory(calls);
      setLoadError('');
    } catch (err: any) {
      setLoadError(err?.message || c.requestFailed);
    } finally {
      setLoading(false);
    }
  }, [connectionId, t.defaultRingtone, c.requestFailed]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const name = conn?.peer_name || c.unknownName;
  const avatarUrl = getAvatarPublicUrl(conn?.peer_avatar_path);
  const avatarColor = useMemo(() => getAvatarColor(name), [name]);
  const canCall = conn ? isCallable(conn) : false;

  const handleCall = useCallback(async () => {
    if (!conn) return;
    if (!conn.peer_voice_available) {
      Alert.alert(c.connectionDetailsTitle, c.cannotCallNoVoice);
      return;
    }
    if (!conn.peer_granted_me_voice) {
      Alert.alert(c.connectionDetailsTitle, c.cannotCallNoGrant);
      return;
    }
    const plan = await getMyPlan();
    navigation.navigate('Dialing', {
      personaKey: 'friend',
      situation: {
        id: 'custom',
        label: t.situationJustCalling,
        emoji: '📞',
      },
      moodKey: 'calm',
      callType: 'listen',
      connectionId,
      contactName: name,
      plan,
    });
  }, [conn, connectionId, name, navigation, c, t]);

  const runAction = async (key: string, fn: () => Promise<void>, after?: () => void) => {
    if (busy) return;
    setBusy(key);
    try {
      await fn();
      await load();
      after?.();
    } catch (err: any) {
      Alert.alert(c.connectionDetailsTitle, connectionActionError(err?.code, c));
    } finally {
      setBusy(null);
    }
  };

  const handleGrant = () => {
    runAction('grant', () => grantVoiceAccess(connectionId));
  };

  const handleRevoke = () => {
    Alert.alert(c.stopSharingVoice, c.myVoiceShared, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.stopSharingVoice,
        style: 'destructive',
        // Revoke only my own voice direction. The peer's grant stays as it is.
        onPress: () => runAction('revoke', () => revokeVoiceAccess(connectionId, 'my_voice')),
      },
    ]);
  };

  const handleRequest = () => {
    runAction('request', () => requestVoiceAccess(connectionId));
  };

  const handleApprove = () => {
    runAction('approve', () => respondConnection(connectionId, true));
  };

  const handleReject = () => {
    Alert.alert(c.rejectTitle, c.rejectMsg, [
      { text: t.cancel, style: 'cancel' },
      { text: c.reject, style: 'destructive', onPress: () => runAction('reject', () => respondConnection(connectionId, false)) },
    ]);
  };

  const handleCancelRequest = () => {
    Alert.alert(c.cancelRequestTitle, c.cancelRequestMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.cancelRequest,
        style: 'destructive',
        onPress: () => runAction('cancel', () => cancelConnectionRequest(connectionId), () => navigation.goBack()),
      },
    ]);
  };

  const handleBlock = () => {
    Alert.alert(c.blockTitle, c.blockMsg, [
      { text: t.cancel, style: 'cancel' },
      { text: c.blockPerson, style: 'destructive', onPress: () => runAction('block', () => blockConnection(connectionId)) },
    ]);
  };

  const handleUnblock = () => {
    runAction('unblock', () => unblockConnection(connectionId));
  };

  const handleRemove = () => {
    Alert.alert(c.revokeConnectionTitle, c.revokeConnectionMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.revokeConnection,
        style: 'destructive',
        onPress: () => runAction('remove', () => removeConnection(connectionId), () => navigation.goBack()),
      },
    ]);
  };

  const formatDate = useCallback((dateStr: string) =>
    new Date(dateStr).toLocaleDateString(locale, {
      day: '2-digit', month: 'short', year: 'numeric',
    }), [locale]);

  const formatDuration = useCallback((secs: number) => {
    if (!secs) return '0:00';
    const m = Math.floor(secs / 60);
    const secsPart = secs % 60;
    return `${m}:${String(secsPart).padStart(2, '0')}`;
  }, []);

  const renderHeader = () => (
    <View style={[S.header, { borderBottomColor: T.divider, backgroundColor: T.navBg }]}>
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        style={S.backBtn}
        hitSlop={HIT_SLOP}
        accessibilityLabel={t.back}
      >
        <Icon name={ICONS.back} size={22} color={T.textPrimary} />
      </TouchableOpacity>
      <Text style={[S.headerTitle, { color: T.textPrimary }]} numberOfLines={1}>
        {c.connectionDetailsTitle}
      </Text>
      <View style={S.backBtn} />
    </View>
  );

  if (loading && !conn) {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'left', 'right']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        {renderHeader()}
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.scrollContent}>
          <View style={S.profileSection}>
            <Skeleton width={rw(96)} height={rw(96)} radius={rw(48)} />
            <Skeleton width="45%" height={22} style={{ marginTop: SPACING.md }} />
            <Skeleton width="30%" height={14} style={{ marginTop: SPACING.sm }} />
            <Skeleton width={120} height={26} radius={13} style={{ marginTop: SPACING.xs }} />
          </View>
          {[1, 2].map(section => (
            <View key={section} style={[S.infoSection, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              {[1, 2, 3].map(row => (
                <View
                  key={row}
                  style={[
                    S.infoRow,
                    { borderBottomColor: T.divider },
                    row === 3 && S.infoRowLast,
                  ]}
                >
                  <Skeleton width="35%" height={14} />
                  <Skeleton width="28%" height={14} />
                </View>
              ))}
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (loadError && !conn) {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'left', 'right']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        {renderHeader()}
        <ErrorState
          title={c.requestFailed}
          message={c.loadFailedHint}
          onRetry={() => { load(); }}
          style={{ flex: 1 }}
        />
      </SafeAreaView>
    );
  }

  if (!conn) {
    return (
      <SafeAreaView style={[S.container, { backgroundColor: T.bg }]} edges={['top', 'left', 'right']}>
        <StatusBar barStyle={T.isDark ? 'light-content' : 'dark-content'} backgroundColor={T.bg} />
        {renderHeader()}
        <EmptyState
          iconName={ICONS.contactsOut}
          title={c.connectionNotFound}
          message={c.connectionNotFoundMsg}
          actionLabel={t.back}
          onAction={() => navigation.goBack()}
          style={{ flex: 1 }}
        />
      </SafeAreaView>
    );
  }

  const isBlocked = conn.status === 'blocked';
  const isActive = conn.status === 'active';
  const isPending = conn.status === 'pending';
  const isIncoming = conn.direction === 'incoming';
  const lastCall = history[0];
  const statusLabel =
    isActive ? c.voiceGranted
      : isBlocked ? c.blockedLabel
        : conn.status === 'rejected' ? c.rejectedLabel
          : conn.status === 'cancelled' ? c.cancelledLabel
            : conn.status === 'revoked' ? c.revokedLabel
              : isIncoming ? c.incomingRequest : c.waitingApproval;
  const statusColor = isBlocked ? T.endRed : isActive && canCall ? T.answerGreen : T.textSecondary;

  // Their voice -> me (controlled by them).
  const theirVoiceText = !conn.peer_voice_available
    ? c.theirVoiceUnavailable
    : conn.their_voice_access === 'granted'
      ? c.theirVoiceGranted
      : conn.their_voice_access === 'requested'
        ? c.theirVoicePending
        : conn.their_voice_access === 'revoked'
          ? c.theirVoiceRevokedDetails
          : c.theirVoiceNotShared;

  // My voice -> them (controlled by me).
  const myVoiceText = !conn.my_voice_available
    ? c.myVoiceUnavailableDetails
    : conn.my_voice_access === 'granted'
      ? c.myVoiceShared
      : conn.my_voice_access === 'requested'
        ? c.peerRequestedMyVoice
        : conn.my_voice_access === 'revoked'
          ? c.myVoiceRevokedDetails
          : c.myVoiceNotShared;

  return (
    <SafeAreaView
      style={[S.container, { backgroundColor: T.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar
        barStyle={T.isDark ? 'light-content' : 'dark-content'}
        backgroundColor={T.bg}
      />

      {renderHeader()}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
      >
        {/* Profile */}
        <View style={[S.profileSection, { backgroundColor: T.navBg }]}>
          <View style={[S.avatar, { backgroundColor: avatarColor }]}>
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={S.avatarImg} />
            ) : (
              <Text style={S.avatarText}>{name.charAt(0).toUpperCase()}</Text>
            )}
          </View>
          <Text style={[S.contactName, { color: T.textPrimary }]} numberOfLines={1}>
            {name}
          </Text>
          {conn.peer_contact_id ? (
            <Text style={[S.contactIdText, { color: T.textSecondary }]}>{conn.peer_contact_id}</Text>
          ) : null}
          <View style={S.badgeRow}>
            <View style={[S.badge, { backgroundColor: statusColor + '18' }]}>
              <Text style={[S.badgeText, { color: statusColor }]}>{statusLabel}</Text>
            </View>
          </View>
        </View>

        {/* Request actions */}
        {isPending && (
          <View style={S.callSection}>
            {isIncoming ? (
              <View style={S.requestBtnRow}>
                <TouchableOpacity
                  style={[S.requestBtn, { backgroundColor: T.answerGreen }]}
                  onPress={handleApprove}
                  disabled={busy !== null}
                  activeOpacity={0.85}
                >
                  {busy === 'approve' ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : null}
                  <Text style={S.requestBtnTextPrimary}>{c.approve}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[S.requestBtn, { backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider }]}
                  onPress={handleReject}
                  disabled={busy !== null}
                  activeOpacity={0.8}
                >
                  {busy === 'reject' ? (
                    <ActivityIndicator size="small" color={T.textSecondary} />
                  ) : null}
                  <Text style={[S.requestBtnText, { color: T.textSecondary }]}>{c.reject}</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                style={[S.requestBtn, { backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider }]}
                onPress={handleCancelRequest}
                disabled={busy !== null}
                activeOpacity={0.8}
              >
                {busy === 'cancel' ? (
                  <ActivityIndicator size="small" color={T.textSecondary} />
                ) : null}
                <Text style={[S.requestBtnText, { color: T.textSecondary }]}>{c.cancelRequest}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Call button */}
        {isActive && (
          <View style={S.callSection}>
            <TouchableOpacity
              style={[
                S.callBtn,
                {
                  backgroundColor: canCall ? T.answerGreen : T.surface,
                  borderColor: canCall ? T.answerGreen : T.divider,
                },
              ]}
              onPress={handleCall}
              activeOpacity={0.85}
              accessibilityLabel={`${t.call} ${name}`}
              accessibilityRole="button"
            >
              <Icon name={ICONS.call} size={18} color={canCall ? '#FFF' : T.textSecondary} />
              <Text
                style={[S.callBtnText, { color: canCall ? '#FFF' : T.textSecondary }]}
                numberOfLines={1}
              >
                {t.call}
              </Text>
            </TouchableOpacity>
            {!canCall && (
              <Text style={[S.callHint, { color: T.textMuted }]}>
                {!conn.peer_voice_available ? c.cannotCallNoVoice : c.cannotCallNoGrant}
              </Text>
            )}
          </View>
        )}

        {/* Voice access */}
        <View style={[S.infoSection, { backgroundColor: T.navBg, borderColor: T.divider }]}>
          <Text style={[S.sectionTitle, { color: T.textMuted }]}>{c.voiceAccessSection}</Text>

          {/* Their voice */}
          <View style={[S.block, { borderBottomColor: T.divider }]}>
            <Text style={[S.blockLabel, { color: T.textSecondary }]}>{c.theirVoiceLabel}</Text>
            <Text style={[S.blockText, { color: T.textPrimary }]}>{theirVoiceText}</Text>
            {isActive && conn.peer_voice_available && conn.their_voice_access !== 'granted' && conn.their_voice_access !== 'requested' ? (
              <>
                <Text style={[S.hint, { color: T.textMuted }]}>{c.requestVoiceHint}</Text>
                <TouchableOpacity
                  style={[S.secondaryBtn, { borderColor: T.answerGreen + '66', backgroundColor: T.answerGreen + '10' }]}
                  onPress={handleRequest}
                  disabled={busy !== null}
                  activeOpacity={0.8}
                >
                  {busy === 'request' ? (
                    <ActivityIndicator size="small" color={T.answerGreen} />
                  ) : (
                    <Icon name={ICONS.mic} size={16} color={T.answerGreen} />
                  )}
                  <Text style={[S.secondaryBtnText, { color: T.answerGreen }]}>{c.requestVoice}</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>

          {/* My voice */}
          {isActive && (
            <View style={[S.block, S.blockLast]}>
              <Text style={[S.blockLabel, { color: T.textSecondary }]}>{c.yourVoiceLabel}</Text>
              <Text style={[S.blockText, { color: T.textPrimary }]}>{myVoiceText}</Text>
              {conn.my_voice_access === 'granted' ? (
                <TouchableOpacity
                  style={[S.secondaryBtn, { borderColor: T.endRed + '55', backgroundColor: T.endRed + '08' }]}
                  onPress={handleRevoke}
                  disabled={busy !== null}
                  activeOpacity={0.8}
                >
                  {busy === 'revoke' ? (
                    <ActivityIndicator size="small" color={T.endRed} />
                  ) : (
                    <Icon name={ICONS.micOff} size={16} color={T.endRed} />
                  )}
                  <Text style={[S.secondaryBtnText, { color: T.endRed }]}>{c.stopSharingVoice}</Text>
                </TouchableOpacity>
              ) : conn.my_voice_available ? (
                <TouchableOpacity
                  style={[S.secondaryBtn, { borderColor: T.answerGreen + '66', backgroundColor: T.answerGreen + '10' }]}
                  onPress={handleGrant}
                  disabled={busy !== null}
                  activeOpacity={0.8}
                >
                  {busy === 'grant' ? (
                    <ActivityIndicator size="small" color={T.answerGreen} />
                  ) : (
                    <Icon name={ICONS.mic} size={16} color={T.answerGreen} />
                  )}
                  <Text style={[S.secondaryBtnText, { color: T.answerGreen }]}>
                    {conn.my_voice_access === 'requested' ? c.approveVoiceRequest : c.shareMyVoice}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>

        {/* Details */}
        <View style={[S.infoSection, { backgroundColor: T.navBg, borderColor: T.divider }]}>
          <Text style={[S.sectionTitle, { color: T.textMuted }]}>{c.detailsSection}</Text>

          <TouchableOpacity
            style={[S.infoRow, { borderBottomColor: T.divider }]}
            onPress={() => navigation.navigate('ContactRingtone', { connectionId, contactName: name })}
            activeOpacity={0.7}
          >
            <Text style={[S.infoLabel, { color: T.textSecondary }]}>{c.ringtoneField}</Text>
            <View style={S.infoValueRow}>
              <Text style={[S.infoValue, { color: T.textPrimary }]}>{ringtoneName}</Text>
              <Icon name={ICONS.forward} size={16} color={T.textMuted} />
            </View>
          </TouchableOpacity>

          {conn.peer_about_character ? (
            <View style={[S.textRow, { borderBottomColor: T.divider }]}>
              <Text style={[S.infoLabel, { color: T.textSecondary }]}>{c.aboutCharacterField}</Text>
              <Text style={[S.infoText, { color: T.textPrimary }]}>{conn.peer_about_character}</Text>
            </View>
          ) : null}

          {isActive && conn.peer_about_me ? (
            <View style={[S.textRow, { borderBottomColor: T.divider }]}>
              <Text style={[S.infoLabel, { color: T.textSecondary }]}>{c.aboutMeField}</Text>
              <Text style={[S.infoText, { color: T.textPrimary }]}>{conn.peer_about_me}</Text>
            </View>
          ) : null}

          {lastCall ? (
            <View style={[S.infoRow, { borderBottomColor: T.divider }]}>
              <Text style={[S.infoLabel, { color: T.textSecondary }]}>{c.lastCalled}</Text>
              <Text style={[S.infoValue, { color: T.textPrimary }]}>{formatDate(lastCall.initiated_at)}</Text>
            </View>
          ) : null}

          <View style={[S.infoRow, S.infoRowLast]}>
            <Text style={[S.infoLabel, { color: T.textSecondary }]}>{c.connectedOn}</Text>
            <Text style={[S.infoValue, { color: T.textPrimary }]}>{formatDate(conn.created_at)}</Text>
          </View>
        </View>

        {/* Recent calls */}
        <View style={[S.infoSection, { backgroundColor: T.navBg, borderColor: T.divider }]}>
          <View style={S.sectionHeadRow}>
            <Text style={[S.sectionTitle, S.sectionTitleInRow, { color: T.textMuted }]}>
              {t.recentCallsSection}
            </Text>
            <TouchableOpacity
              style={S.sectionLinkBtn}
              onPress={() => navigation.navigate('ConnectionCalls', { connectionId, contactName: name })}
              hitSlop={HIT_SLOP}
              accessibilityRole="button"
              accessibilityLabel={c.viewCallHistory}
            >
              <Text style={[S.sectionLink, { color: T.answerGreen }]}>{c.viewCallHistory}</Text>
            </TouchableOpacity>
          </View>

          {history.length === 0 ? (
            <View style={S.emptyHistory}>
              <Icon name={ICONS.history} size={20} color={T.textMuted} />
              <Text style={[S.hint, { color: T.textMuted }]}>{t.noCalls}</Text>
            </View>
          ) : (
            history.map((record, index) => {
              const bad = isUnansweredCallStatus(record.status);
              const iconColor = bad ? T.endRed : T.answerGreen;
              const iconBg = bad ? T.endRed + '15' : T.answerGreen + '15';
              const iconName = bad
                ? ICONS.callMissed
                : record.direction === 'incoming' ? ICONS.callIncoming : ICONS.callOutgoing;
              const seconds = record.duration_seconds ?? 0;
              const showDuration = record.status === 'completed' || seconds > 0;
              return (
                <View
                  key={record.call_id}
                  style={[
                    S.historyRow,
                    { borderBottomColor: T.divider },
                    index === history.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  <View style={[S.historyIcon, { backgroundColor: iconBg }]}>
                    <Icon name={iconName} size={16} color={iconColor} />
                  </View>
                  <View style={S.historyInfo}>
                    <Text style={[S.historyType, { color: T.textPrimary }]}>
                      {callStatusLabel(record.status, c)}
                    </Text>
                    <Text style={[S.historyDate, { color: T.textMuted }]}>
                      {formatDate(record.initiated_at)} · {record.direction === 'incoming' ? c.incomingCall : c.outgoingCall}
                    </Text>
                  </View>
                  <Text style={[S.historyDuration, { color: T.textSecondary }]}>
                    {showDuration ? formatDuration(seconds) : '—'}
                  </Text>
                </View>
              );
            })
          )}
        </View>

        {/* Danger actions */}
        {(isBlocked || isPending || isActive) && (
          <View style={S.dangerSection}>
            {isBlocked ? (
              <TouchableOpacity
                style={[S.dangerBtn, { borderColor: T.answerGreen + '66', backgroundColor: T.answerGreen + '08' }]}
                onPress={handleUnblock}
                disabled={busy !== null}
                activeOpacity={0.8}
              >
                {busy === 'unblock' ? (
                  <ActivityIndicator size="small" color={T.answerGreen} />
                ) : (
                  <Icon name={ICONS.shield} size={16} color={T.answerGreen} />
                )}
                <Text style={[S.dangerBtnText, { color: T.answerGreen }]}>{c.unblockPerson}</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[S.dangerBtn, { borderColor: T.endRed + '55', backgroundColor: T.endRed + '08' }]}
                onPress={handleBlock}
                disabled={busy !== null}
                activeOpacity={0.8}
              >
                {busy === 'block' ? (
                  <ActivityIndicator size="small" color={T.endRed} />
                ) : (
                  <Icon name={ICONS.shield} size={16} color={T.endRed} />
                )}
                <Text style={[S.dangerBtnText, { color: T.endRed }]}>{c.blockPerson}</Text>
              </TouchableOpacity>
            )}

            {isActive && (
              <TouchableOpacity
                style={[S.dangerBtn, { borderColor: T.divider, backgroundColor: T.surface }]}
                onPress={handleRemove}
                disabled={busy !== null}
                activeOpacity={0.8}
              >
                {busy === 'remove' ? (
                  <ActivityIndicator size="small" color={T.textSecondary} />
                ) : (
                  <Icon name={ICONS.delete} size={16} color={T.textSecondary} />
                )}
                <Text style={[S.dangerBtnText, { color: T.textSecondary }]}>{c.revokeConnection}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        <SafeAreaView edges={['bottom']} style={S.bottomPad} />
      </ScrollView>
    </SafeAreaView>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },
  loader: { flex: 1 },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.sm,
    borderBottomWidth: 1, minHeight: TOUCH.lg,
  },
  backBtn: { width: TOUCH.md, alignItems: 'flex-start', justifyContent: 'center' },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2,
  },
  scrollContent: {
    flexGrow: 1, paddingHorizontal: SPACING.xl, paddingTop: SPACING.md,
    paddingBottom: SPACING.xxxl, gap: SPACING.md,
  },

  notFound: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING.xxxl, gap: SPACING.md },
  notFoundTitle: { fontSize: FONT.xl, fontWeight: '600', textAlign: 'center' },
  notFoundMsg: { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(20) },
  primaryBtn: {
    marginTop: SPACING.sm, borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.xxl, paddingVertical: SPACING.md, minHeight: TOUCH.md,
  },
  primaryBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },

  profileSection: {
    alignItems: 'center', paddingTop: SPACING.lg,
    paddingBottom: SPACING.sm, paddingHorizontal: SPACING.xl, gap: SPACING.xs,
  },
  avatar: {
    width: rw(96), height: rw(96), borderRadius: rw(48),
    alignItems: 'center', justifyContent: 'center', elevation: 6,
    marginBottom: SPACING.xs, overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: '#FFF', fontSize: FONT.xxl, fontWeight: '600' },
  contactName: { fontSize: FONT.xxxl, fontWeight: '600', letterSpacing: -0.3, textAlign: 'center' },
  contactIdText: { fontSize: FONT.sm, fontWeight: '600', letterSpacing: 0.5 },
  badgeRow: {
    flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.xs,
    flexWrap: 'wrap', justifyContent: 'center',
  },
  badge: { paddingHorizontal: SPACING.md, paddingVertical: rs(4), borderRadius: RADIUS.md },
  badgeText: { fontSize: FONT.xs, fontWeight: '600' },

  callSection: { paddingHorizontal: 0, paddingTop: SPACING.xs, gap: SPACING.xs },
  requestBtnRow: { flexDirection: 'row', gap: SPACING.sm },
  requestBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.xs, minHeight: TOUCH.md, borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.lg,
  },
  requestBtnTextPrimary: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },
  requestBtnText: { fontSize: FONT.md, fontWeight: '600' },
  callBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    minHeight: TOUCH.md, borderRadius: RADIUS.pill, gap: SPACING.sm,
    borderWidth: 1, paddingHorizontal: SPACING.xl,
  },
  callBtnText: { fontSize: FONT.md, fontWeight: '600', flexShrink: 1 },
  callHint: { fontSize: FONT.xs, lineHeight: rs(16), textAlign: 'center', paddingHorizontal: SPACING.sm },

  infoSection: { borderRadius: RADIUS.lg, borderWidth: 1, overflow: 'hidden' },
  sectionHeadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionTitle: {
    fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase',
    paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.sm,
  },
  sectionTitleInRow: { flex: 1, paddingBottom: SPACING.md },
  sectionLinkBtn: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.md, paddingBottom: SPACING.sm },
  sectionLink: { fontSize: FONT.xs, fontWeight: '600' },
  block: {
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    borderBottomWidth: 1, gap: SPACING.sm,
  },
  blockLast: { borderBottomWidth: 0 },
  blockLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  blockText: { fontSize: FONT.md, lineHeight: rs(21) },
  hint: { fontSize: FONT.xs, lineHeight: rs(16) },
  secondaryBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, borderRadius: RADIUS.pill, borderWidth: 1.5,
    paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, minHeight: TOUCH.md,
  },
  secondaryBtnText: { fontSize: FONT.sm, fontWeight: '600' },

  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    borderBottomWidth: 1, minHeight: TOUCH.md, gap: SPACING.md,
  },
  infoRowLast: { borderBottomWidth: 0 },
  infoLabel: { fontSize: FONT.md, flexShrink: 0 },
  infoValue: { fontSize: FONT.md, maxWidth: '55%', textAlign: 'right' },
  infoValueRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  textRow: {
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    borderBottomWidth: 1, gap: SPACING.xs,
  },
  infoText: { fontSize: FONT.sm, lineHeight: rs(20) },

  emptyHistory: {
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.xl,
    alignItems: 'center', gap: SPACING.sm,
  },
  historyRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md,
    borderBottomWidth: 1, gap: SPACING.md, minHeight: TOUCH.md,
  },
  historyIcon: {
    width: rw(40), height: rw(40), borderRadius: rw(20),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  historyInfo:     { flex: 1, minWidth: 0 },
  historyType:     { fontSize: FONT.sm, fontWeight: '600' },
  historyDate:     { fontSize: FONT.xs, marginTop: rs(2) },
  historyDuration: { fontSize: FONT.sm, fontWeight: '500', flexShrink: 0 },

  dangerSection: { paddingHorizontal: 0, paddingTop: SPACING.xs, gap: SPACING.sm },
  dangerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, borderRadius: RADIUS.pill, borderWidth: 1.5,
    paddingVertical: SPACING.sm, minHeight: TOUCH.md,
  },
  dangerBtnText: { fontSize: FONT.sm, fontWeight: '600' },
  bottomPad: { height: 0 },
});
