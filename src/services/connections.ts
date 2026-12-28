import { supabase } from './supabase';
import { BACKEND_URL } from '../config/env';

// ─── Connections (Phase 39 model) ─────────────────────────────────────────────
// The app never writes the connection tables directly. All changes go through
// the SECURITY DEFINER functions. Reads use the connection_profiles view, which
// hides internal user IDs and voice secrets.

export type ConnectionStatus = 'pending' | 'active' | 'rejected' | 'cancelled' | 'revoked' | 'blocked';
export type PlanId = 'free' | 'pro' | 'premium';

// One permission row is one direction (grantor -> grantee).
export type VoiceAccessDirection = 'my_voice' | 'peer_voice';
export type VoiceAccessState = 'granted' | 'requested' | 'revoked' | 'none';

export interface ConnectionProfile {
  connection_id: string;
  status: ConnectionStatus;
  direction: 'incoming' | 'outgoing';
  i_am_owner: boolean;
  peer_name: string | null;
  peer_avatar_path: string | null;
  peer_contact_id: string | null;
  peer_about_me: string | null;
  peer_about_character: string | null;
  peer_voice_available: boolean;
  peer_granted_me_voice: boolean;
  my_voice_granted_to_peer: boolean;
  peer_requested_my_voice: boolean;
  my_voice_request_pending: boolean;
  // Directional state: their voice -> me, and my voice -> them.
  their_voice_access: VoiceAccessState;
  my_voice_access: VoiceAccessState;
  my_voice_available: boolean;
  created_at: string;
  updated_at: string;
  status_changed_at: string | null;
}

export type ReportCategory =
  | 'inappropriate_content'
  | 'harassment'
  | 'impersonation'
  | 'unwanted_contact'
  | 'spam'
  | 'other';

export interface CallSummaryItem {
  id: string;
  session_id: string;
  summary_text: string | null;
  topics: string[] | null;
  topic_details: Record<string, string> | null;
  mood_detected: string | null;
  generated_at: string | null;
  created_at: string;
}

export type CallHistoryStatus =
  | 'initiated'
  | 'connecting'
  | 'active'
  | 'completed'
  | 'missed'
  | 'rejected'
  | 'failed'
  | 'cancelled';

export interface CallHistoryItem {
  call_id: string;
  connection_id: string | null;
  call_type: 'connection_voice' | 'ai_extension' | 'listen_mode';
  status: CallHistoryStatus;
  direction: 'incoming' | 'outgoing';
  participant_role: 'caller' | 'receiver' | 'ai_only';
  join_status: 'pending' | 'joined' | 'missed' | 'declined';
  peer_name: string | null;
  peer_avatar_path: string | null;
  initiated_at: string;
  connected_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  end_reason: string | null;
  has_summary: boolean;
  other_participant_role: 'caller' | 'receiver' | 'ai_only' | null;
  participant_count: number;
  voice_owner_is_me: boolean;
  voice_owner_relationship: 'my_voice' | 'their_voice' | 'unknown';
  safety_state: 'none' | 'blocked' | 'flagged';
}

const CONNECTION_COLUMNS =
  'connection_id, status, direction, i_am_owner, peer_name, peer_avatar_path, ' +
  'peer_contact_id, peer_about_me, peer_about_character, peer_voice_available, ' +
  'peer_granted_me_voice, my_voice_granted_to_peer, peer_requested_my_voice, ' +
  'my_voice_request_pending, their_voice_access, my_voice_access, my_voice_available, ' +
  'created_at, updated_at, status_changed_at';

const CALL_HISTORY_COLUMNS =
  'call_id, connection_id, call_type, status, direction, participant_role, join_status, ' +
  'peer_name, peer_avatar_path, initiated_at, connected_at, ended_at, duration_seconds, ' +
  'end_reason, has_summary, other_participant_role, participant_count, voice_owner_is_me, ' +
  'voice_owner_relationship, safety_state';

// Turn a Postgres / PostgREST error into an error that carries the code
// (for example VOICE_ACCESS_DENIED) so screens can show a local message.
function rpcError(error: any): Error & { code?: string } {
  const raw = String(error?.message || 'UNKNOWN');
  const match = raw.match(/[A-Z][A-Z_]{3,}/);
  const code = match ? match[0] : 'UNKNOWN';
  const err = new Error(code) as Error & { code?: string };
  err.code = code;
  return err;
}

export function isCallable(c: ConnectionProfile): boolean {
  return c.status === 'active' && c.peer_granted_me_voice && c.peer_voice_available;
}

export async function getMyConnections(): Promise<ConnectionProfile[]> {
  const { data, error } = await supabase
    .from('connection_profiles')
    .select(CONNECTION_COLUMNS)
    .order('updated_at', { ascending: false });
  if (error) throw rpcError(error);
  return (data ?? []) as unknown as ConnectionProfile[];
}

export async function getConnection(connectionId: string): Promise<ConnectionProfile | null> {
  const { data, error } = await supabase
    .from('connection_profiles')
    .select(CONNECTION_COLUMNS)
    .eq('connection_id', connectionId)
    .maybeSingle();
  if (error) throw rpcError(error);
  return (data as ConnectionProfile | null) ?? null;
}

export async function respondConnection(connectionId: string, approve: boolean): Promise<void> {
  const { error } = await supabase.rpc('respond_connection', {
    p_connection_id: connectionId,
    p_approve: approve,
  });
  if (error) throw rpcError(error);
}

// Cancel an outgoing pending request. Only the requester can do this.
export async function cancelConnectionRequest(connectionId: string): Promise<void> {
  const { error } = await supabase.rpc('cancel_connection_request', {
    p_connection_id: connectionId,
  });
  if (error) throw rpcError(error);
}

// Ask the backend to send an Expo push to the owner. This is best effort:
// the connection request is already saved in the database.
export async function notifyConnectionRequest(connectionId: string): Promise<void> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    await fetch(`${BACKEND_URL}/connections/notify-request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ connectionId }),
    });
  } catch {
    // Push is optional. The request state does not depend on it.
  }
}

export async function removeConnection(connectionId: string): Promise<void> {
  const { error } = await supabase.rpc('remove_connection', { p_connection_id: connectionId });
  if (error) throw rpcError(error);
}

export async function grantVoiceAccess(connectionId: string): Promise<void> {
  const { error } = await supabase.rpc('grant_voice_access', { p_connection_id: connectionId });
  if (error) throw rpcError(error);
}

// Revoke one direction only. 'my_voice' stops sharing the caller's voice.
// 'peer_voice' gives up the caller's access to the peer's voice.
export async function revokeVoiceAccess(
  connectionId: string,
  direction: VoiceAccessDirection = 'my_voice'
): Promise<void> {
  const { error } = await supabase.rpc('revoke_voice_access', {
    p_connection_id: connectionId,
    p_direction: direction,
  });
  if (error) throw rpcError(error);
}

export async function requestVoiceAccess(connectionId: string): Promise<void> {
  const { error } = await supabase.rpc('request_voice_access', { p_connection_id: connectionId });
  if (error) throw rpcError(error);
}

export async function blockConnection(connectionId: string, reason: string | null = null): Promise<void> {
  const { error } = await supabase.rpc('block_connection', {
    p_connection_id: connectionId,
    p_reason: reason,
  });
  if (error) throw rpcError(error);
}

export async function unblockConnection(connectionId: string): Promise<void> {
  const { error } = await supabase.rpc('unblock_connection', { p_connection_id: connectionId });
  if (error) throw rpcError(error);
}

export async function startConnectionCall(connectionId: string): Promise<string> {
  const { data, error } = await supabase.rpc('start_connection_call', {
    p_connection_id: connectionId,
  });
  if (error) throw rpcError(error);
  if (!data) throw new Error('CALL_START_FAILED');
  return data as string;
}

export async function endConnectionCall(callId: string, reason = 'user_hangup'): Promise<void> {
  const { error } = await supabase.rpc('end_call', {
    p_call_id: callId,
    p_reason: reason,
  });
  if (error) throw rpcError(error);
}

// Reject an incoming call. Only the receiver of the call can do this.
export async function rejectConnectionCall(callId: string): Promise<void> {
  const { error } = await supabase.rpc('reject_connection_call', {
    p_call_id: callId,
  });
  if (error) throw rpcError(error);
}

// Read the saved row for one call after the server ends it. The view returns
// only calls where the signed-in user is a participant.
export async function getCallRecord(callId: string): Promise<CallHistoryItem | null> {
  const { data, error } = await supabase
    .from('call_history')
    .select(CALL_HISTORY_COLUMNS)
    .eq('call_id', callId)
    .maybeSingle();
  if (error) throw rpcError(error);
  return (data as unknown as CallHistoryItem | null) ?? null;
}

export async function getCallHistory(limit = 50): Promise<CallHistoryItem[]> {
  const { data, error } = await supabase
    .from('call_history')
    .select(CALL_HISTORY_COLUMNS)
    .order('initiated_at', { ascending: false })
    .limit(limit);
  if (error) throw rpcError(error);
  return (data ?? []) as unknown as CallHistoryItem[];
}

export async function getConnectionCallHistory(
  connectionId: string,
  limit = 20
): Promise<CallHistoryItem[]> {
  const { data, error } = await supabase
    .from('call_history')
    .select(CALL_HISTORY_COLUMNS)
    .eq('connection_id', connectionId)
    .order('initiated_at', { ascending: false })
    .limit(limit);
  if (error) throw rpcError(error);
  return (data ?? []) as unknown as CallHistoryItem[];
}

// Summaries for one connection. Only the signed-in user can read their own
// summaries (RLS on call_summaries). Expired summaries are left out.
export async function getConnectionCallSummaries(
  connectionId: string,
  limit = 30
): Promise<CallSummaryItem[]> {
  const history = await getConnectionCallHistory(connectionId, 100);
  const ids = history.map((h) => h.call_id);
  if (ids.length === 0) return [];

  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from('call_summaries')
    .select('id, session_id, summary_text, topics, topic_details, mood_detected, generated_at, created_at')
    .in('session_id', ids)
    .eq('status', 'generated')
    .or(`retain_until.is.null,retain_until.gt.${nowIso}`)
    .order('generated_at', { ascending: false })
    .limit(limit);
  if (error) throw rpcError(error);
  return (data ?? []) as unknown as CallSummaryItem[];
}

// Delete one of the signed-in user's summaries.
export async function deleteCallSummary(summaryId: string): Promise<void> {
  const { error } = await supabase
    .from('call_summaries')
    .delete()
    .eq('id', summaryId);
  if (error) throw rpcError(error);
}

// Read the signed-in user's summary retention preference.
export async function getSummaryRetention(): Promise<30 | 60 | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return 30;
    const { data, error } = await supabase
      .from('user_settings')
      .select('summary_retention_days')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error || !data) return 30;
    const v = data.summary_retention_days;
    return v === 30 || v === 60 ? v : null;
  } catch {
    return 30;
  }
}

// Save the signed-in user's summary retention preference.
export async function setSummaryRetention(days: 30 | 60 | null): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('NOT_AUTHENTICATED');
  const { error } = await supabase
    .from('user_settings')
    .upsert(
      { user_id: user.id, summary_retention_days: days },
      { onConflict: 'user_id' }
    );
  if (error) throw rpcError(error);
}

// Report a person by connection. No internal user IDs leave the app.
export async function reportConnection(
  connectionId: string,
  category: ReportCategory,
  description?: string
): Promise<string> {
  const clean = description?.trim();
  const { data, error } = await supabase.rpc('report_connection', {
    p_connection_id: connectionId,
    p_category: category,
    p_description: clean ? clean : null,
  });
  if (error) throw rpcError(error);
  return data as string;
}

export type SubscriptionStatus = 'active' | 'past_due' | 'cancelled' | 'expired';

export interface SubscriptionState {
  plan: PlanId;
  status: SubscriptionStatus;
  provider: string | null;
  currentPeriodEnd: string | null;
  isExpired: boolean;
}

// Read the signed-in user's plan and billing state from the server. A plan is
// effective only when the subscription is active and not past its period end,
// the same rule the server uses for limits.
export async function getMySubscriptionState(): Promise<SubscriptionState> {
  const empty: SubscriptionState = {
    plan: 'free',
    status: 'active',
    provider: null,
    currentPeriodEnd: null,
    isExpired: false,
  };
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return empty;
    const { data, error } = await supabase
      .from('subscriptions')
      .select('plan, status, provider, current_period_end')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error || !data) return empty;

    const currentPeriodEnd = data.current_period_end ?? null;
    const isExpired = !!currentPeriodEnd && new Date(currentPeriodEnd).getTime() <= Date.now();
    const effectivePlan: PlanId =
      data.status === 'active' && !isExpired && (data.plan === 'pro' || data.plan === 'premium')
        ? data.plan
        : 'free';

    return {
      plan: effectivePlan,
      status: data.status as SubscriptionStatus,
      provider: data.provider ?? null,
      currentPeriodEnd,
      isExpired,
    };
  } catch {
    return empty;
  }
}

export async function getMyPlan(): Promise<PlanId> {
  return (await getMySubscriptionState()).plan;
}

// Call-introduction context for the AI voice. Only active connections expose
// About Character and About Me. The context never includes private memory.
export async function getConnectionCallContext(
  connectionId: string | undefined
): Promise<{ contactName: string; context: string }> {
  if (!connectionId) return { contactName: '', context: '' };
  try {
    const c = await getConnection(connectionId);
    if (!c || c.status !== 'active') return { contactName: c?.peer_name || '', context: '' };
    const lines: string[] = [];
    lines.push(`You are speaking as ${c.peer_name || 'this person'} on a Chai call between connected people.`);
    if (c.peer_about_character) lines.push(`Introduction style: ${c.peer_about_character}`);
    if (c.peer_about_me) lines.push(`About them: ${c.peer_about_me}`);
    return { contactName: c.peer_name || '', context: `\n${lines.join('\n')}` };
  } catch {
    return { contactName: '', context: '' };
  }
}

export const CALL_LIMITS: Record<PlanId, number> = {
  free: 3 * 60,
  pro: 15 * 60,
  premium: 30 * 60,
};

export const AI_CALL_EXTENSION_PRICE_INR = 25;
export const AI_CALL_EXTENSION_SECONDS = 10 * 60;

export interface AiCallExtensionStatus {
  plan: PlanId;
  remainingSeconds: number;
  freeMonthlyUsed: boolean;
  pendingOrderId: string | null;
  canPurchase: boolean;
}

// Read-only view of the signed-in user's AI-call extension minutes and the
// Free monthly eligibility. The server owns all limits and balances.
export async function getAiCallExtensionStatus(): Promise<AiCallExtensionStatus> {
  const empty: AiCallExtensionStatus = {
    plan: 'free',
    remainingSeconds: 0,
    freeMonthlyUsed: false,
    pendingOrderId: null,
    canPurchase: false,
  };
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return empty;

    const plan = (await getMySubscriptionState()).plan;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [creditsRes, ordersRes] = await Promise.all([
      supabase
        .from('minute_credits')
        .select('seconds_left, voided_at, expires_at')
        .eq('user_id', user.id),
      supabase
        .from('minute_extension_orders')
        .select('id, status, plan_at_purchase, created_at')
        .eq('user_id', user.id)
        .gte('created_at', monthStart),
    ]);

    const remainingSeconds = (creditsRes.data ?? []).reduce((sum, row: any) => {
      if (row.voided_at) return sum;
      if (row.expires_at && new Date(row.expires_at).getTime() <= Date.now()) return sum;
      return sum + Math.max(0, Number(row.seconds_left) || 0);
    }, 0);

    const orders = ordersRes.data ?? [];
    const freeMonthlyUsed = orders.some(
      (o: any) => o.plan_at_purchase === 'free' && (o.status === 'pending' || o.status === 'paid')
    );
    const pendingOrderId = orders.find((o: any) => o.status === 'pending')?.id ?? null;

    return {
      plan,
      remainingSeconds,
      freeMonthlyUsed,
      pendingOrderId,
      canPurchase: !(plan === 'free' && freeMonthlyUsed),
    };
  } catch {
    return empty;
  }
}

// Create a pending purchase order on the server. This does NOT mark the order
// paid and does NOT add minutes. Payment confirmation must come from the
// payment provider webhook through the service role.
export async function createAiCallExtensionOrder(): Promise<string> {
  const { data, error } = await supabase.rpc('create_minute_extension_order');
  if (error) throw rpcError(error);
  return data as string;
}
