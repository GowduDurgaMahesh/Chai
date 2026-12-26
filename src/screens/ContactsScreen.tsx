import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView, Image,
  StyleSheet, StatusBar, TextInput, RefreshControl, ActivityIndicator,
  Alert, Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useTheme, getAvatarColor } from '../constants/theme';
import {
  getMyConnections, respondConnection, cancelConnectionRequest, isCallable, getMyPlan,
  removeConnection, blockConnection, unblockConnection, reportConnection,
  grantVoiceAccess,
  ConnectionProfile, ReportCategory,
} from '../services/connections';
import { getAvatarPublicUrl } from '../services/profile';
import { useStrings } from '../localization/LocalizationContext';
import { useConnectionStrings, connectionActionError } from '../localization/connectionStrings';
import { useShareStrings } from '../localization/shareStrings';
import { Icon, ICONS, IconName } from '../components/ui';
import {
  SPACING, FONT, RADIUS, TOUCH, HIT_SLOP, rw, rs,
} from '../constants/responsive';

function initialsOf(name: string): string {
  return name.split(' ').filter(Boolean)
    .map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';
}

function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  return `${d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}, ` +
    `${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

const REPORT_CATEGORIES: { key: ReportCategory; labelKey: string }[] = [
  { key: 'inappropriate_content', labelKey: 'reportCategoryInappropriate' },
  { key: 'harassment',            labelKey: 'reportCategoryHarassment' },
  { key: 'impersonation',         labelKey: 'reportCategoryImpersonation' },
  { key: 'unwanted_contact',      labelKey: 'reportCategoryUnwanted' },
  { key: 'spam',                  labelKey: 'reportCategorySpam' },
  { key: 'other',                 labelKey: 'reportCategoryOther' },
];

export default function ContactsScreen() {
  const navigation = useNavigation<any>();
  const T = useTheme();
  const t = useStrings();
  const c = useConnectionStrings();
  const sh = useShareStrings();

  const [rows, setRows]             = useState<ConnectionProfile[]>([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch]         = useState('');
  const [loadError, setLoadError]   = useState('');
  const [busyId, setBusyId]         = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState('');

  // Action sheet for one active connection
  const [sheetRow, setSheetRow]     = useState<ConnectionProfile | null>(null);

  // Report sheet
  const [reportRow, setReportRow]   = useState<ConnectionProfile | null>(null);
  const [reportCat, setReportCat]   = useState<ReportCategory | null>(null);
  const [reportDesc, setReportDesc] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState('');

  const successTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (successTimer.current) clearTimeout(successTimer.current);
  }, []);

  const notifySuccess = useCallback((msg: string) => {
    if (successTimer.current) clearTimeout(successTimer.current);
    setSuccessMsg(msg);
    successTimer.current = setTimeout(() => setSuccessMsg(''), 3500);
  }, []);

  useFocusEffect(
    useCallback(() => { load(false); }, [])
  );

  const load = async (isRefresh: boolean) => {
    if (isRefresh) setRefreshing(true);
    else { setLoading(true); setLoadError(''); }

    try {
      const data = await getMyConnections();
      setRows(data);
      setLoadError('');
    } catch (err: any) {
      setLoadError(err?.message ?? c.requestFailed);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ── Request actions ────────────────────────────────────────────────────────
  const handleApprove = useCallback(async (row: ConnectionProfile) => {
    if (busyId) return;
    setBusyId(row.connection_id);
    try {
      await respondConnection(row.connection_id, true);
      await load(true);
      notifySuccess(c.successApproved);
    } catch (err: any) {
      Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
    } finally {
      setBusyId(null);
    }
  }, [busyId, c, notifySuccess]);

  const handleReject = useCallback((row: ConnectionProfile) => {
    Alert.alert(c.rejectTitle, c.rejectMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.reject,
        style: 'destructive',
        onPress: async () => {
          if (busyId) return;
          setBusyId(row.connection_id);
          try {
            await respondConnection(row.connection_id, false);
            await load(true);
            notifySuccess(c.successRejected);
          } catch (err: any) {
            Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }, [busyId, c, t.cancel, notifySuccess]);

  const handleCancel = useCallback((row: ConnectionProfile) => {
    Alert.alert(c.cancelRequestTitle, c.cancelRequestMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.cancelRequest,
        style: 'destructive',
        onPress: async () => {
          if (busyId) return;
          setBusyId(row.connection_id);
          try {
            await cancelConnectionRequest(row.connection_id);
            await load(true);
            notifySuccess(c.successCancelled);
          } catch (err: any) {
            Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }, [busyId, c, t.cancel, notifySuccess]);

  // ── Active connection actions ──────────────────────────────────────────────
  const handleCall = useCallback(async (row: ConnectionProfile) => {
    if (!isCallable(row)) {
      const msg = !row.peer_voice_available ? c.cannotCallNoVoice : c.cannotCallNoGrant;
      Alert.alert(c.connectionDetailsTitle, msg, [
        { text: t.cancel, style: 'cancel' },
        {
          text: c.manageVoiceAccess,
          onPress: () => navigation.navigate('ContactDetails', { connectionId: row.connection_id }),
        },
      ]);
      return;
    }
    const plan = await getMyPlan();
    navigation.navigate('Dialing', {
      personaKey: 'friend',
      situation: {
        id: 'custom',
        label: 'Just wanted to hear your voice',
        emoji: '📞',
      },
      moodKey: 'calm',
      callType: 'listen',
      connectionId: row.connection_id,
      contactName: row.peer_name || 'Unknown',
      plan,
    });
  }, [navigation, c, t.cancel]);

  const handleRevoke = useCallback((row: ConnectionProfile) => {
    Alert.alert(c.revokeConnectionTitle, c.revokeConnectionMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.revokeConnection,
        style: 'destructive',
        onPress: async () => {
          if (busyId) return;
          setBusyId(row.connection_id);
          try {
            await removeConnection(row.connection_id);
            await load(true);
            notifySuccess(c.successRevoked);
          } catch (err: any) {
            Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }, [busyId, c, t.cancel, notifySuccess]);

  const handleBlock = useCallback((row: ConnectionProfile) => {
    Alert.alert(c.blockTitle, c.blockMsg, [
      { text: t.cancel, style: 'cancel' },
      {
        text: c.blockPerson,
        style: 'destructive',
        onPress: async () => {
          if (busyId) return;
          setBusyId(row.connection_id);
          try {
            await blockConnection(row.connection_id);
            await load(true);
            notifySuccess(c.successBlocked);
          } catch (err: any) {
            Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  }, [busyId, c, t.cancel, notifySuccess]);

  const handleApproveVoice = useCallback(async (row: ConnectionProfile) => {
    if (busyId) return;
    setBusyId(row.connection_id);
    try {
      await grantVoiceAccess(row.connection_id);
      await load(true);
      notifySuccess(c.successVoiceApproved);
    } catch (err: any) {
      Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
    } finally {
      setBusyId(null);
    }
  }, [busyId, c, notifySuccess]);

  const handleUnblock = useCallback(async (row: ConnectionProfile) => {
    if (busyId) return;
    setBusyId(row.connection_id);
    try {
      await unblockConnection(row.connection_id);
      await load(true);
      notifySuccess(c.successUnblocked);
    } catch (err: any) {
      Alert.alert(c.connectionsTitle, connectionActionError(err?.code, c));
    } finally {
      setBusyId(null);
    }
  }, [busyId, c, notifySuccess]);

  // ── Sheet navigation ───────────────────────────────────────────────────────
  const openSheet = (row: ConnectionProfile) => setSheetRow(row);
  const closeSheet = () => setSheetRow(null);

  const goFromSheet = (target: 'ContactDetails' | 'ConnectionCalls' | 'ConnectionSummaries') => {
    const row = sheetRow;
    if (!row) return;
    setSheetRow(null);
    const name = row.peer_name || 'Unknown';
    if (target === 'ContactDetails') {
      navigation.navigate('ContactDetails', { connectionId: row.connection_id });
    } else {
      navigation.navigate(target, { connectionId: row.connection_id, contactName: name });
    }
  };

  const confirmFromSheet = (kind: 'revoke' | 'block') => {
    const row = sheetRow;
    if (!row) return;
    setSheetRow(null);
    if (kind === 'revoke') handleRevoke(row);
    else handleBlock(row);
  };

  const openReport = () => {
    const row = sheetRow;
    if (!row) return;
    setSheetRow(null);
    setReportRow(row);
    setReportCat(null);
    setReportDesc('');
    setReportError('');
  };

  const closeReport = () => {
    if (reportBusy) return;
    setReportRow(null);
    setReportError('');
  };

  const submitReport = async () => {
    if (!reportRow || !reportCat || reportBusy) return;
    setReportBusy(true);
    setReportError('');
    try {
      await reportConnection(reportRow.connection_id, reportCat, reportDesc);
      setReportBusy(false);
      setReportRow(null);
      setReportCat(null);
      setReportDesc('');
      notifySuccess(c.reportSuccess);
    } catch {
      setReportBusy(false);
      setReportError(c.reportFailed);
    }
  };

  // ── Data groups ────────────────────────────────────────────────────────────
  const q = search.trim().toLowerCase();
  const matches = useCallback((row: ConnectionProfile) => {
    if (!q) return true;
    return (row.peer_name || '').toLowerCase().includes(q);
  }, [q]);

  const incoming = useMemo(
    () => rows.filter(r => r.status === 'pending' && r.direction === 'incoming' && matches(r)),
    [rows, matches]
  );
  const outgoing = useMemo(
    () => rows.filter(r => r.status === 'pending' && r.direction === 'outgoing' && matches(r)),
    [rows, matches]
  );
  const active = useMemo(
    () => rows.filter(r => r.status === 'active' && matches(r)),
    [rows, matches]
  );
  const previous = useMemo(
    () => rows
      .filter(r => r.status !== 'pending' && r.status !== 'active' && matches(r))
      .sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || '')),
    [rows, matches]
  );

  const totalRows = rows.length;
  const hasAnyResult = incoming.length + outgoing.length + active.length + previous.length > 0;

  // ── Small pieces ───────────────────────────────────────────────────────────
  const avatar = (row: ConnectionProfile, size: number) => {
    const name = row.peer_name || 'Unknown';
    const url = getAvatarPublicUrl(row.peer_avatar_path);
    return (
      <View style={[S.avatar, {
        width: rw(size), height: rw(size), borderRadius: rw(size / 2),
        backgroundColor: getAvatarColor(name),
      }]}>
        {url ? (
          <Image source={{ uri: url }} style={S.avatarImg} />
        ) : (
          <Text style={[S.avatarText, { fontSize: size >= 52 ? FONT.lg : FONT.sm }]}>
            {initialsOf(name)}
          </Text>
        )}
      </View>
    );
  };

  const sectionLabel = (label: string, count?: number) => (
    <View style={S.sectionHead}>
      <Text style={[S.sectionLabel, { color: T.textMuted }]}>{label}</Text>
      {typeof count === 'number' && (
        <View style={[S.countPill, { backgroundColor: T.surface }]}>
          <Text style={[S.countText, { color: T.textSecondary }]}>{count}</Text>
        </View>
      )}
    </View>
  );

  const subLabel = (label: string, count: number) => (
    <Text style={[S.subLabel, { color: T.textSecondary }]}>
      {label}{'  '}
      <Text style={{ color: count > 0 ? T.answerGreen : T.textMuted }}>{count}</Text>
    </Text>
  );

  const emptyLine = (text: string) => (
    <View style={[S.emptyCard, { backgroundColor: T.bgSecondary, borderColor: T.divider }]}>
      <Text style={[S.emptyText, { color: T.textMuted }]}>{text}</Text>
    </View>
  );

  const previousLabel = (row: ConnectionProfile): { text: string; color: string } => {
    switch (row.status) {
      case 'blocked':   return { text: c.blockedLabel,   color: T.endRed };
      case 'rejected':  return { text: c.rejectedLabel,  color: T.textSecondary };
      case 'cancelled': return { text: c.cancelledLabel, color: T.textSecondary };
      default:          return { text: c.revokedLabel,   color: T.textSecondary };
    }
  };

  // Their voice -> me. This direction is controlled by them.
  const theirVoiceText = (row: ConnectionProfile): { text: string; color: string } => {
    if (!row.peer_voice_available) return { text: c.theirVoiceUnavailableLabel, color: T.textMuted };
    switch (row.their_voice_access) {
      case 'granted':   return { text: c.theirVoiceShared, color: T.answerGreen };
      case 'requested': return { text: c.theirVoicePendingLabel, color: T.textSecondary };
      case 'revoked':   return { text: c.theirVoiceRevokedLabel, color: T.textSecondary };
      default:          return { text: c.theirVoiceNotSharedLabel, color: T.textMuted };
    }
  };

  // My voice -> them. This direction is controlled by me.
  const yourVoiceText = (row: ConnectionProfile): { text: string; color: string } => {
    if (!row.my_voice_available) return { text: c.yourVoiceUnavailableLabel, color: T.textMuted };
    switch (row.my_voice_access) {
      case 'granted':   return { text: c.yourVoiceSharedLabel, color: T.answerGreen };
      case 'requested': return { text: c.yourVoiceRequestedLabel, color: T.textSecondary };
      case 'revoked':   return { text: c.yourVoiceRevokedLabel, color: T.textMuted };
      default:          return { text: c.yourVoiceNotSharedLabel, color: T.textMuted };
    }
  };

  // ── Pending rows ───────────────────────────────────────────────────────────
  const renderPendingRow = (row: ConnectionProfile, isLast: boolean) => {
    const name = row.peer_name || 'Unknown';
    const busy = busyId === row.connection_id;
    const isIncoming = row.direction === 'incoming';
    return (
      <View
        key={row.connection_id}
        style={[S.pendingRow, !isLast && { borderBottomWidth: 1, borderBottomColor: T.divider }]}
      >
        <TouchableOpacity
          style={S.rowMain}
          onPress={() => navigation.navigate('ContactDetails', { connectionId: row.connection_id })}
          activeOpacity={0.7}
          accessibilityLabel={name}
        >
          {avatar(row, 44)}
          <View style={S.info}>
            <Text style={[S.name, { color: T.textPrimary }]} numberOfLines={1}>{name}</Text>
            <Text style={[S.sub, { color: T.textMuted }]} numberOfLines={1}>
              {isIncoming ? c.incomingRequest : c.waitingApproval}
            </Text>
          </View>
        </TouchableOpacity>

        <View style={S.rowActions}>
          {busy ? (
            <ActivityIndicator size="small" color={T.answerGreen} />
          ) : isIncoming ? (
            <>
              <TouchableOpacity
                style={[S.pillBtn, { backgroundColor: T.answerGreen }]}
                onPress={() => handleApprove(row)}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={`${c.approve} ${name}`}
              >
                <Text style={S.pillBtnTextPrimary}>{c.approve}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[S.pillBtn, { backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider }]}
                onPress={() => handleReject(row)}
                activeOpacity={0.8}
                accessibilityRole="button"
                accessibilityLabel={`${c.reject} ${name}`}
              >
                <Text style={[S.pillBtnText, { color: T.textSecondary }]}>{c.reject}</Text>
              </TouchableOpacity>
            </>
          ) : (
            <TouchableOpacity
              style={[S.pillBtn, { backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider }]}
              onPress={() => handleCancel(row)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${c.cancelRequest} ${name}`}
            >
              <Text style={[S.pillBtnText, { color: T.textSecondary }]}>{c.cancelRequest}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  };

  // ── Active connection card ─────────────────────────────────────────────────
  const renderActiveCard = (row: ConnectionProfile) => {
    const name = row.peer_name || 'Unknown';
    const canCall = isCallable(row);
    const voice = theirVoiceText(row);
    const yourVoice = yourVoiceText(row);
    const busy = busyId === row.connection_id;

    return (
      <View
        key={row.connection_id}
        style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}
      >
        {/* Head: photo, name, relationship + voice availability */}
        <View style={S.cardHead}>
          {avatar(row, 52)}
          <View style={S.cardHeadInfo}>
            <Text style={[S.cardName, { color: T.textPrimary }]} numberOfLines={1}>{name}</Text>
            <View style={S.badgeRow}>
              <View style={[S.badge, { backgroundColor: T.answerGreen + '18' }]}>
                <View style={[S.dot, { backgroundColor: T.answerGreen }]} />
                <Text style={[S.badgeText, { color: T.answerGreen }]}>{c.connectedStatus}</Text>
              </View>
              <View style={[S.badge, {
                backgroundColor: row.peer_voice_available ? T.answerGreen + '12' : T.surface,
              }]}>
                <Icon
                  name={ICONS.voice}
                  size={12}
                  color={row.peer_voice_available ? T.answerGreen : T.textMuted}
                />
                <Text style={[S.badgeText, {
                  color: row.peer_voice_available ? T.answerGreen : T.textMuted,
                }]}>
                  {row.peer_voice_available ? c.voiceAvailableLabel : c.voiceUnavailableLabel}
                </Text>
              </View>
            </View>
          </View>
          <TouchableOpacity
            style={[S.iconBtn, { backgroundColor: T.surface }]}
            onPress={() => openSheet(row)}
            activeOpacity={0.7}
            hitSlop={HIT_SLOP}
            accessibilityRole="button"
            accessibilityLabel={`${c.moreActions} ${name}`}
          >
            <Icon name={ICONS.more} size={20} color={T.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* About Me */}
        {row.peer_about_me ? (
          <View style={[S.aboutBlock, { borderTopColor: T.divider }]}>
            <Text style={[S.aboutLabel, { color: T.textMuted }]}>{c.aboutMeLabel}</Text>
            <Text style={[S.aboutText, { color: T.textPrimary }]} numberOfLines={3}>
              {row.peer_about_me}
            </Text>
          </View>
        ) : null}

        {/* About Character */}
        {row.peer_about_character ? (
          <View style={[S.aboutBlock, { borderTopColor: T.divider }]}>
            <Text style={[S.aboutLabel, { color: T.textMuted }]}>{c.aboutCharacterLabel}</Text>
            <Text style={[S.aboutText, { color: T.textPrimary }]} numberOfLines={3}>
              {row.peer_about_character}
            </Text>
          </View>
        ) : null}

        {/* Voice access status */}
        <View style={[S.statusBlock, { borderTopColor: T.divider }]}>
          <Text style={[S.aboutLabel, { color: T.textMuted }]}>{c.voiceAccessStatusLabel}</Text>
          <View style={S.statusRow}>
            <Text style={[S.statusKey, { color: T.textSecondary }]}>{c.theirVoiceLabel}</Text>
            <Text style={[S.statusValue, { color: voice.color }]} numberOfLines={1}>{voice.text}</Text>
          </View>
          <View style={S.statusRow}>
            <Text style={[S.statusKey, { color: T.textSecondary }]}>{c.yourVoiceLabel}</Text>
            <Text style={[S.statusValue, { color: yourVoice.color }]} numberOfLines={1}>
              {yourVoice.text}
            </Text>
          </View>
          {row.my_voice_access === 'requested' && row.my_voice_available ? (
            <TouchableOpacity
              style={[S.approveVoiceBtn, { backgroundColor: T.answerGreen }]}
              onPress={() => handleApproveVoice(row)}
              disabled={busy}
              activeOpacity={0.85}
              accessibilityRole="button"
              accessibilityLabel={`${c.approveVoiceRequest} ${name}`}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <Icon name={ICONS.checkmark} size={14} color="#FFF" />
              )}
              <Text style={S.approveVoiceBtnText}>{c.approveVoiceRequest}</Text>
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Call */}
        <TouchableOpacity
          style={[
            S.callBtn,
            { backgroundColor: canCall ? T.answerGreen : T.surface, borderColor: T.divider },
            !canCall && { borderWidth: 1 },
          ]}
          onPress={() => handleCall(row)}
          disabled={busy}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`${t.call} ${name}`}
        >
          {busy ? (
            <ActivityIndicator size="small" color={canCall ? '#FFF' : T.textSecondary} />
          ) : (
            <Icon name={ICONS.call} size={18} color={canCall ? '#FFF' : T.textSecondary} />
          )}
          <Text
            style={[S.callBtnText, { color: canCall ? '#FFF' : T.textSecondary }]}
            numberOfLines={1}
          >
            {t.call}
          </Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ── Previous connection row ────────────────────────────────────────────────
  const renderPreviousRow = (row: ConnectionProfile, isLast: boolean) => {
    const name = row.peer_name || 'Unknown';
    const label = previousLabel(row);
    const busy = busyId === row.connection_id;
    const isBlocked = row.status === 'blocked';

    return (
      <View
        key={row.connection_id}
        style={[S.pendingRow, !isLast && { borderBottomWidth: 1, borderBottomColor: T.divider }]}
      >
        <TouchableOpacity
          style={S.rowMain}
          onPress={() => navigation.navigate('ContactDetails', { connectionId: row.connection_id })}
          activeOpacity={0.7}
          accessibilityLabel={name}
        >
          {avatar(row, 40)}
          <View style={S.info}>
            <Text style={[S.name, { color: T.textPrimary }]} numberOfLines={1}>{name}</Text>
            <Text style={[S.sub, { color: label.color }]} numberOfLines={1}>{label.text}</Text>
          </View>
        </TouchableOpacity>

        {isBlocked && (
          busy ? (
            <ActivityIndicator size="small" color={T.answerGreen} />
          ) : (
            <TouchableOpacity
              style={[S.pillBtn, { backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider }]}
              onPress={() => handleUnblock(row)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={`${c.unblockPerson} ${name}`}
            >
              <Text style={[S.pillBtnText, { color: T.textSecondary }]}>{c.unblockPerson}</Text>
            </TouchableOpacity>
          )
        )}
      </View>
    );
  };

  // ── Static values for sheets ───────────────────────────────────────────────
  const sheetName = sheetRow?.peer_name || 'Unknown';
  const reportName = reportRow?.peer_name || 'Unknown';
  const reportCatLabel = (key: string): string => {
    switch (key) {
      case 'reportCategoryInappropriate': return c.reportCategoryInappropriate;
      case 'reportCategoryHarassment':    return c.reportCategoryHarassment;
      case 'reportCategoryImpersonation': return c.reportCategoryImpersonation;
      case 'reportCategoryUnwanted':      return c.reportCategoryUnwanted;
      case 'reportCategorySpam':          return c.reportCategorySpam;
      default:                            return c.reportCategoryOther;
    }
  };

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
          style={S.headerSide}
          hitSlop={HIT_SLOP}
          accessibilityLabel={t.back}
        >
          <Icon name={ICONS.back} size={22} color={T.textPrimary} />
        </TouchableOpacity>
        <Text style={[S.headerTitle, { color: T.textPrimary }]}>{c.connectionsTitle}</Text>
        <TouchableOpacity
          style={S.headerSide}
          onPress={() => navigation.navigate('ShareContact')}
          hitSlop={HIT_SLOP}
          accessibilityLabel={sh.shareContactCta}
          accessibilityRole="button"
        >
          <Icon name={ICONS.share} size={22} color={T.answerGreen} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      {!loading && !loadError && totalRows > 0 && (
        <View style={[S.searchWrap, { backgroundColor: T.navBg, borderBottomColor: T.divider }]}>
          <View style={[S.searchBox, { backgroundColor: T.searchBg }]}>
            <Icon name={ICONS.search} size={16} color={T.textMuted} />
            <TextInput
              style={[S.searchInput, { color: T.textPrimary }]}
              placeholder={c.searchConnections}
              placeholderTextColor={T.textMuted}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} hitSlop={HIT_SLOP} accessibilityLabel={t.close}>
                <Icon name={ICONS.close} size={16} color={T.textMuted} />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* Success banner */}
      {successMsg ? (
        <View style={[S.successBanner, { backgroundColor: T.answerGreen + '16', borderColor: T.answerGreen + '40' }]}>
          <Icon name={ICONS.check} size={16} color={T.answerGreen} />
          <Text style={[S.successText, { color: T.answerGreen }]} numberOfLines={2}>{successMsg}</Text>
        </View>
      ) : null}

      {/* Body */}
      {loading ? (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.listPad}>
          {[1, 2, 3].map(i => (
            <View key={i} style={[S.card, { backgroundColor: T.navBg, borderColor: T.divider }]}>
              <View style={S.cardHead}>
                <View style={[S.avatar, { width: rw(52), height: rw(52), borderRadius: rw(26), backgroundColor: T.surface }]} />
                <View style={S.skelLines}>
                  <View style={[S.skelLine1, { backgroundColor: T.surface }]} />
                  <View style={[S.skelLine2, { backgroundColor: T.surface }]} />
                </View>
              </View>
              <View style={[S.skelLine3, { backgroundColor: T.surface }]} />
              <View style={[S.skelBtn, { backgroundColor: T.surface }]} />
            </View>
          ))}
        </ScrollView>
      ) : loadError ? (
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.endRed + '12' }]}>
            <Icon name={ICONS.warning} size={32} color={T.endRed} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{c.requestFailed}</Text>
          <Text style={[S.stateMsg, { color: T.textMuted }]}>{c.loadFailedHint}</Text>
          <TouchableOpacity
            style={[S.stateBtn, { backgroundColor: T.answerGreen }]}
            onPress={() => load(false)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={t.retry}
          >
            <Text style={S.stateBtnText}>{t.retry}</Text>
          </TouchableOpacity>
        </View>
      ) : totalRows === 0 ? (
        <View style={S.stateWrap}>
          <View style={[S.stateIconBox, { backgroundColor: T.surface }]}>
            <Icon name={ICONS.contactsOut} size={32} color={T.textMuted} />
          </View>
          <Text style={[S.stateTitle, { color: T.textPrimary }]}>{c.noConnectionsYet}</Text>
          <Text style={[S.stateMsg, { color: T.textMuted }]}>{c.noConnectionsHint}</Text>
          <TouchableOpacity
            style={[S.stateBtn, { backgroundColor: T.answerGreen }]}
            onPress={() => navigation.navigate('ShareContact')}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={S.stateBtnText}>{sh.shareContactCta}</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          style={S.list}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={S.listPad}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => load(true)}
              tintColor={T.answerGreen}
              colors={[T.answerGreen]}
            />
          }
        >
          {/* A search with no matches hides the empty sections below. */}
          {!(q.length > 0 && !hasAnyResult) && (
            <>
          {/* ── PENDING ── */}
          {sectionLabel(c.pendingSection)}
          {subLabel(c.incomingSection, incoming.length)}
          {incoming.length === 0
            ? emptyLine(c.noIncomingRequests)
            : (
              <View style={[S.groupCard, { backgroundColor: T.navBg, borderColor: T.divider }]}>
                {incoming.map((row, i) => renderPendingRow(row, i === incoming.length - 1))}
              </View>
            )
          }
          {subLabel(c.outgoingSection, outgoing.length)}
          {outgoing.length === 0
            ? emptyLine(c.noOutgoingRequests)
            : (
              <View style={[S.groupCard, { backgroundColor: T.navBg, borderColor: T.divider }]}>
                {outgoing.map((row, i) => renderPendingRow(row, i === outgoing.length - 1))}
              </View>
            )
          }

          {/* ── ACTIVE ── */}
          {sectionLabel(c.activeSection, active.length)}
          {active.length === 0
            ? emptyLine(c.noConnectedPeople)
            : (
              <>
                <Text style={[S.subLabel, { color: T.textSecondary }]}>{c.connectedPeopleSection}</Text>
                {active.map(renderActiveCard)}
              </>
            )
          }

          {/* ── REVOKED / PREVIOUS ── */}
          {sectionLabel(c.previousSection, previous.length)}
          {previous.length === 0
            ? emptyLine(c.noPreviousConnections)
            : (
              <>
                <Text style={[S.previousHint, { color: T.textMuted }]}>{c.previousHint}</Text>
                <View style={[S.groupCard, { backgroundColor: T.navBg, borderColor: T.divider }]}>
                  {previous.map((row, i) => renderPreviousRow(row, i === previous.length - 1))}
                </View>
              </>
            )
          }
            </>
          )}

          {q.length > 0 && !hasAnyResult && (
            <View style={S.noResultWrap}>
              <Text style={[S.noResultTitle, { color: T.textPrimary }]}>{t.noResultsFound}</Text>
              <Text style={[S.noResultMsg, { color: T.textMuted }]}>{t.noResultsFor(search.trim())}</Text>
            </View>
          )}

          <View style={{ height: rw(96) }} />
        </ScrollView>
      )}

      {/* FAB */}
      <TouchableOpacity
        style={[S.fab, { backgroundColor: T.answerGreen }]}
        onPress={() => navigation.navigate('ShareContact')}
        activeOpacity={0.85}
        accessibilityLabel={sh.shareContactCta}
        accessibilityRole="button"
      >
        <Icon name={ICONS.share} size={18} color="#FFF" />
        <Text style={S.fabText}>{sh.shareContactCta}</Text>
      </TouchableOpacity>

      {/* ── Action sheet for active connection ── */}
      <Modal
        visible={sheetRow !== null}
        transparent
        animationType="fade"
        onRequestClose={closeSheet}
      >
        <View style={S.modalBackdrop}>
          <TouchableOpacity
            style={S.backdropPress}
            activeOpacity={1}
            onPress={closeSheet}
            accessibilityLabel={t.close}
          />
          <View style={[S.sheet, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            <View style={[S.sheetHandle, { backgroundColor: T.divider }]} />
            <Text style={[S.sheetTitle, { color: T.textPrimary }]} numberOfLines={1}>
              {sheetName}
            </Text>

            <SheetOption
              icon={ICONS.history}
              label={c.viewCallHistory}
              color={T.textPrimary}
              iconColor={T.blue}
              borderColor={T.divider}
              onPress={() => goFromSheet('ConnectionCalls')}
            />
            <SheetOption
              icon={ICONS.document}
              label={c.viewCallSummaries}
              color={T.textPrimary}
              iconColor={T.blue}
              borderColor={T.divider}
              onPress={() => goFromSheet('ConnectionSummaries')}
            />
            <SheetOption
              icon={ICONS.mic2}
              label={c.manageVoiceAccess}
              color={T.textPrimary}
              iconColor={T.answerGreen}
              borderColor={T.divider}
              onPress={() => goFromSheet('ContactDetails')}
            />
            <SheetOption
              icon={ICONS.flag}
              label={c.reportPerson}
              color={T.textPrimary}
              iconColor={T.textSecondary}
              borderColor={T.divider}
              onPress={openReport}
            />
            <SheetOption
              icon={ICONS.revoke}
              label={c.revokeConnection}
              color={T.endRed}
              iconColor={T.endRed}
              borderColor={T.divider}
              onPress={() => confirmFromSheet('revoke')}
            />
            <SheetOption
              icon={ICONS.shield}
              label={c.blockPerson}
              color={T.endRed}
              iconColor={T.endRed}
              borderColor={null}
              onPress={() => confirmFromSheet('block')}
            />

            <TouchableOpacity
              style={[S.sheetCancel, { backgroundColor: T.surface }]}
              onPress={closeSheet}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel={t.cancel}
            >
              <Text style={[S.sheetCancelText, { color: T.textPrimary }]}>{t.cancel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* ── Report sheet ── */}
      <Modal
        visible={reportRow !== null}
        transparent
        animationType="fade"
        onRequestClose={closeReport}
      >
        <KeyboardAvoidingView
          style={S.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <TouchableOpacity
            style={S.backdropPress}
            activeOpacity={1}
            onPress={closeReport}
            accessibilityLabel={t.close}
          />
          <View style={[S.sheet, { backgroundColor: T.navBg, borderColor: T.divider }]}>
            <View style={[S.sheetHandle, { backgroundColor: T.divider }]} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
            <Text style={[S.sheetTitle, { color: T.textPrimary }]} numberOfLines={1}>
              {c.reportTitle}
            </Text>
            <Text style={[S.sheetSub, { color: T.textMuted }]} numberOfLines={1}>{reportName}</Text>
            <Text style={[S.sheetHint, { color: T.textMuted }]}>{c.reportHint}</Text>

            <Text style={[S.reportLabel, { color: T.textSecondary }]}>{c.reportCategoryLabel}</Text>
            {REPORT_CATEGORIES.map(cat => {
              const selected = reportCat === cat.key;
              return (
                <TouchableOpacity
                  key={cat.key}
                  style={[
                    S.reportOption,
                    {
                      backgroundColor: selected ? T.answerGreen + '12' : T.surface,
                      borderColor: selected ? T.answerGreen : T.divider,
                    },
                  ]}
                  onPress={() => setReportCat(cat.key)}
                  disabled={reportBusy}
                  activeOpacity={0.8}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={reportCatLabel(cat.labelKey)}
                >
                  <View style={[S.radioOuter, { borderColor: selected ? T.answerGreen : T.textMuted }]}>
                    {selected ? <View style={[S.radioInner, { backgroundColor: T.answerGreen }]} /> : null}
                  </View>
                  <Text style={[S.reportOptionText, { color: T.textPrimary }]}>
                    {reportCatLabel(cat.labelKey)}
                  </Text>
                </TouchableOpacity>
              );
            })}

            <Text style={[S.reportLabel, { color: T.textSecondary }]}>{c.reportDescriptionLabel}</Text>
            <TextInput
              style={[
                S.reportInput,
                { backgroundColor: T.searchBg, color: T.textPrimary, borderColor: T.divider },
              ]}
              placeholder={c.reportDescriptionPlaceholder}
              placeholderTextColor={T.textMuted}
              value={reportDesc}
              onChangeText={setReportDesc}
              multiline
              maxLength={1000}
              editable={!reportBusy}
              textAlignVertical="top"
            />

            {reportError ? (
              <View style={[S.reportErrorBox, { backgroundColor: T.endRed + '12', borderColor: T.endRed + '40' }]}>
                <Icon name={ICONS.warning} size={14} color={T.endRed} />
                <Text style={[S.reportErrorText, { color: T.endRed }]}>{reportError}</Text>
              </View>
            ) : null}

            <View style={S.reportBtns}>
              <TouchableOpacity
                style={[S.reportBtn, { backgroundColor: T.surface, borderWidth: 1, borderColor: T.divider }]}
                onPress={closeReport}
                disabled={reportBusy}
                activeOpacity={0.8}
                accessibilityRole="button"
              >
                <Text style={[S.reportBtnText, { color: T.textSecondary }]}>{t.cancel}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[S.reportBtn, {
                  backgroundColor: reportCat ? T.endRed : T.surface,
                  borderWidth: reportCat ? 0 : 1,
                  borderColor: T.divider,
                }]}
                onPress={submitReport}
                disabled={!reportCat || reportBusy}
                activeOpacity={0.85}
                accessibilityRole="button"
                accessibilityLabel={c.reportSubmit}
              >
                {reportBusy ? (
                  <ActivityIndicator size="small" color="#FFF" />
                ) : (
                  <Text style={[S.reportBtnText, { color: reportCat ? '#FFF' : T.textMuted }]}>
                    {c.reportSubmit}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

function SheetOption({
  icon, label, color, iconColor, borderColor, onPress,
}: {
  icon: IconName;
  label: string;
  color: string;
  iconColor: string;
  borderColor: string | null;
  onPress: () => void;
}) {
  const T = useTheme();
  return (
    <TouchableOpacity
      style={[
        S.sheetOption,
        borderColor ? { borderBottomWidth: 1, borderBottomColor: borderColor } : null,
      ]}
      onPress={onPress}
      activeOpacity={0.7}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <View style={[S.sheetIconBox, { backgroundColor: T.surface }]}>
        <Icon name={icon} size={18} color={iconColor} />
      </View>
      <Text style={[S.sheetOptionText, { color }]} numberOfLines={1}>{label}</Text>
      <Icon name={ICONS.forward} size={16} color={T.textMuted} />
    </TouchableOpacity>
  );
}

const S = StyleSheet.create({
  container: { flex: 1 },

  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md, borderBottomWidth: 1,
  },
  headerSide:  { width: TOUCH.sm, alignItems: 'center', justifyContent: 'center' },
  headerTitle: {
    flex: 1, fontSize: FONT.lg, fontWeight: '600',
    textAlign: 'center', letterSpacing: -0.2,
  },

  searchWrap: {
    paddingHorizontal: SPACING.xl, paddingVertical: SPACING.sm, borderBottomWidth: 1,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md, height: rs(40),
  },
  searchInput: { flex: 1, fontSize: FONT.md, paddingVertical: 0 },

  successBanner: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    marginHorizontal: SPACING.xl, marginTop: SPACING.md,
    borderRadius: RADIUS.md, borderWidth: 1,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
  },
  successText: { flex: 1, fontSize: FONT.sm, fontWeight: '500' },

  list: { flex: 1 },
  listPad: { paddingTop: SPACING.xs, paddingBottom: SPACING.lg },

  sectionHead: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.xl, paddingBottom: SPACING.xs,
  },
  sectionLabel: {
    fontSize: FONT.xs, fontWeight: '700', letterSpacing: 1,
  },
  countPill: {
    borderRadius: RADIUS.pill, paddingHorizontal: rs(8), paddingVertical: rs(1),
    minWidth: rw(22), alignItems: 'center',
  },
  countText: { fontSize: FONT.xs, fontWeight: '700' },
  subLabel: {
    fontSize: FONT.sm, fontWeight: '600',
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.sm, paddingBottom: SPACING.xs,
  },
  previousHint: {
    fontSize: FONT.xs, lineHeight: rs(16),
    paddingHorizontal: SPACING.xl, paddingBottom: SPACING.sm,
  },

  groupCard: {
    marginHorizontal: SPACING.xl,
    borderRadius: RADIUS.lg, borderWidth: 1, overflow: 'hidden',
  },
  card: {
    marginHorizontal: SPACING.xl, marginBottom: SPACING.md,
    borderRadius: RADIUS.lg, borderWidth: 1, padding: SPACING.lg,
  },
  emptyCard: {
    marginHorizontal: SPACING.xl,
    borderRadius: RADIUS.md, borderWidth: 1, borderStyle: 'dashed',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.md,
  },
  emptyText: { fontSize: FONT.sm },

  pendingRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    gap: SPACING.sm, minHeight: TOUCH.lg,
  },
  rowMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, minWidth: 0 },
  avatar: { alignItems: 'center', justifyContent: 'center', flexShrink: 0, overflow: 'hidden' },
  avatarImg: { width: '100%', height: '100%' },
  avatarText: { color: '#FFF', fontWeight: '700', letterSpacing: 0.4 },
  info: { flex: 1, minWidth: 0 },
  name: { fontSize: FONT.md, fontWeight: '500' },
  sub: { fontSize: FONT.sm, marginTop: rs(2) },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs, flexShrink: 0 },
  pillBtn: {
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md,
    paddingVertical: rs(6), minHeight: rs(32), alignItems: 'center', justifyContent: 'center',
  },
  pillBtnTextPrimary: { color: '#FFF', fontSize: FONT.xs, fontWeight: '600' },
  pillBtnText: { fontSize: FONT.xs, fontWeight: '600' },

  cardHead: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  cardHeadInfo: { flex: 1, minWidth: 0, gap: rs(4) },
  cardName: { fontSize: FONT.lg, fontWeight: '600', letterSpacing: -0.1 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.xs, alignItems: 'center' },
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: rs(4),
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.sm, paddingVertical: rs(3),
  },
  badgeText: { fontSize: FONT.xs, fontWeight: '600' },
  dot: { width: rs(6), height: rs(6), borderRadius: rs(3) },
  iconBtn: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },

  aboutBlock: {
    borderTopWidth: 1, paddingTop: SPACING.sm, gap: rs(2),
  },
  aboutLabel: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  aboutText: { fontSize: FONT.sm, lineHeight: rs(19) },

  statusBlock: {
    borderTopWidth: 1, paddingTop: SPACING.sm, gap: SPACING.xs,
  },
  statusRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.md },
  statusKey: { fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.6, flexShrink: 0 },
  statusValue: { fontSize: FONT.sm, fontWeight: '500', flexShrink: 1, textAlign: 'right' },
  requestHint: { fontSize: FONT.xs, fontWeight: '500' },
  approveVoiceBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: rs(6), alignSelf: 'flex-start',
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.md,
    minHeight: rs(34), paddingVertical: rs(6),
  },
  approveVoiceBtnText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },

  callBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, minHeight: TOUCH.md, borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.xl, marginTop: rs(2),
  },
  callBtnText: { fontSize: FONT.md, fontWeight: '600' },

  skelLines: { flex: 1, gap: SPACING.sm },
  skelLine1: { height: rs(14), borderRadius: RADIUS.sm, width: '55%' },
  skelLine2: { height: rs(11), borderRadius: RADIUS.sm, width: '40%' },
  skelLine3: { height: rs(12), borderRadius: RADIUS.sm, width: '85%', marginTop: SPACING.md },
  skelBtn: { height: TOUCH.md, borderRadius: RADIUS.pill, marginTop: SPACING.md, opacity: 0.6 },

  stateWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
    padding: SPACING.xxxl, gap: SPACING.md,
  },
  stateIconBox: {
    width: rw(64), height: rw(64), borderRadius: rw(32),
    alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm,
  },
  stateTitle: { fontSize: FONT.xl, fontWeight: '600', textAlign: 'center', letterSpacing: -0.2 },
  stateMsg:   { fontSize: FONT.sm, textAlign: 'center', lineHeight: rs(20) },
  stateBtn: {
    marginTop: SPACING.sm, borderRadius: RADIUS.pill,
    paddingHorizontal: SPACING.xxl, paddingVertical: SPACING.md, minHeight: TOUCH.md,
  },
  stateBtnText: { color: '#FFF', fontSize: FONT.md, fontWeight: '600' },

  noResultWrap: { alignItems: 'center', padding: SPACING.xxxl, gap: SPACING.xs },
  noResultTitle: { fontSize: FONT.lg, fontWeight: '600' },
  noResultMsg: { fontSize: FONT.sm, textAlign: 'center' },

  fab: {
    position: 'absolute', bottom: SPACING.xxl, right: SPACING.xl,
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderRadius: RADIUS.pill, paddingHorizontal: SPACING.xl, paddingVertical: SPACING.md,
    elevation: 6, shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.35, shadowRadius: 10,
  },
  fabText: { color: '#FFF', fontSize: FONT.sm, fontWeight: '600' },

  // ── Sheets ──
  modalBackdrop: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  backdropPress: { flex: 1 },
  sheet: {
    borderTopLeftRadius: RADIUS.xxl, borderTopRightRadius: RADIUS.xxl,
    borderWidth: 1, borderBottomWidth: 0,
    paddingHorizontal: SPACING.xl, paddingTop: SPACING.sm,
    paddingBottom: SPACING.xxxl, maxHeight: '90%',
  },
  sheetHandle: {
    alignSelf: 'center', width: rw(40), height: rs(4),
    borderRadius: RADIUS.pill, marginBottom: SPACING.md,
  },
  sheetTitle: { fontSize: FONT.lg, fontWeight: '600', textAlign: 'center' },
  sheetSub: { fontSize: FONT.sm, textAlign: 'center', marginTop: rs(2) },
  sheetHint: { fontSize: FONT.xs, lineHeight: rs(16), marginTop: SPACING.xs, textAlign: 'center' },
  sheetOption: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    paddingVertical: SPACING.md, minHeight: TOUCH.lg,
  },
  sheetIconBox: {
    width: rw(36), height: rw(36), borderRadius: rw(18),
    alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  },
  sheetOptionText: { flex: 1, fontSize: FONT.md, fontWeight: '500' },
  sheetCancel: {
    marginTop: SPACING.md, borderRadius: RADIUS.pill,
    minHeight: TOUCH.md, alignItems: 'center', justifyContent: 'center',
  },
  sheetCancelText: { fontSize: FONT.md, fontWeight: '600' },

  reportLabel: {
    fontSize: FONT.xs, fontWeight: '700', letterSpacing: 0.6,
    textTransform: 'uppercase', marginTop: SPACING.md, marginBottom: SPACING.xs,
  },
  reportOption: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.md,
    borderWidth: 1, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    minHeight: TOUCH.md, marginBottom: SPACING.xs,
  },
  radioOuter: {
    width: rw(18), height: rw(18), borderRadius: rw(9), borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  radioInner: { width: rw(8), height: rw(8), borderRadius: rw(4) },
  reportOptionText: { flex: 1, fontSize: FONT.md },
  reportInput: {
    borderWidth: 1, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    minHeight: rs(84), fontSize: FONT.md,
  },
  reportErrorBox: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    borderWidth: 1, borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm,
    marginTop: SPACING.sm,
  },
  reportErrorText: { flex: 1, fontSize: FONT.sm },
  reportBtns: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md },
  reportBtn: {
    flex: 1, minHeight: TOUCH.md, borderRadius: RADIUS.pill,
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: SPACING.md,
  },
  reportBtnText: { fontSize: FONT.md, fontWeight: '600' },
});
