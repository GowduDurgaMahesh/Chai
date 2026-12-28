// Hand-maintained types for the Phase 39 Contact Connection foundation.
// Regenerate with Supabase CLI (`npx supabase gen types typescript`) when the
// project starts tracking generated types.

export type PlanId = 'free' | 'pro' | 'premium';
export type ConnectionStatus = 'pending' | 'active' | 'rejected' | 'cancelled' | 'revoked' | 'blocked';
export type PermissionStatus = 'requested' | 'granted' | 'revoked';
export type VoiceCloneStatus = 'none' | 'processing' | 'ready' | 'failed';
export type CallStatus = 'initiated' | 'connecting' | 'active' | 'completed' | 'missed' | 'rejected' | 'cancelled' | 'failed';

// ─── Tables ──────────────────────────────────────────────────────────────────

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_path: string | null;
  contact_id: string;
  about_me: string | null;
  about_character: string | null;
  memory_opt_in: boolean;
  memory_text: string | null;
  push_token: string | null;
  is_active: boolean;
  is_permanently_blocked: boolean;
  created_at: string;
  updated_at: string;
}

export type ProfileUpdate = Partial<
  Pick<
    Profile,
    'full_name' | 'avatar_path' | 'about_me' | 'about_character' | 'memory_opt_in' | 'memory_text' | 'push_token'
  >
>;

export interface UserSettings {
  user_id: string;
  summary_retention_days: 30 | 60 | null; // null = keep until user deletes
  call_notifications_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  user_id: string;
  plan: PlanId;
  status: 'active' | 'past_due' | 'cancelled' | 'expired';
  provider: string | null;
  provider_ref: string | null;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface UsageDaily {
  user_id: string;
  usage_date: string;
  seconds_used: number;
  calls_count: number;
  updated_at: string;
}

export interface MinuteCredit {
  id: string;
  user_id: string;
  seconds_total: number;
  seconds_left: number;
  price_inr: number;
  provider: string | null;
  provider_ref: string | null;
  purchased_at: string;
  voided_at: string | null;
  source: 'ai_call_extension';
  plan_at_purchase: PlanId;
  free_month: string | null;
  expires_at: string | null; // null = never expires; stays until consumed
}

export interface MinuteExtensionOrder {
  id: string;
  user_id: string;
  price_inr: number;
  seconds_total: number;
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded';
  plan_at_purchase: PlanId;
  free_month: string | null;
  payment_provider: string | null;
  provider_order_id: string | null;
  provider_payment_id: string | null;
  credit_id: string | null;
  created_at: string;
  updated_at: string;
  paid_at: string | null;
}

export interface MinuteCreditUsage {
  id: string;
  credit_id: string;
  user_id: string;
  call_session_id: string;
  seconds_used: number;
  created_at: string;
}

export interface VoiceProfileSafe {
  id: string;
  clone_status: VoiceCloneStatus;
  is_enabled: boolean;
  is_deleted: boolean;
  duration_seconds: number | null;
  file_size_bytes: number | null;
  consent_confirmed_at: string | null;
  mime_type: string | null;
  disabled_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Connection {
  id: string;
  requester_id: string;
  owner_id: string;
  share_token_id: string | null;
  status: ConnectionStatus;
  status_changed_by: string | null;
  status_changed_at: string | null;
  request_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface VoicePermission {
  id: string;
  connection_id: string;
  grantor_id: string; // owns the voice
  grantee_id: string; // may use the voice
  status: PermissionStatus;
  granted_at: string | null;
  revoked_at: string | null;
  revoke_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface CallSession {
  id: string;
  connection_id: string | null;
  call_type: 'connection_voice' | 'ai_extension' | 'listen_mode';
  voice_owner_id: string | null;
  status: CallStatus;
  initiated_at: string;
  connected_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  end_reason: string | null;
  safety_state: 'none' | 'blocked' | 'flagged';
  backend_session_id: string | null;
  created_at: string;
}

export interface CallParticipant {
  id: string;
  session_id: string;
  user_id: string;
  role: 'caller' | 'receiver' | 'ai_only';
  direction: 'outgoing' | 'incoming' | null;
  join_status: 'pending' | 'joined' | 'missed' | 'declined';
  joined_at: string | null;
  left_at: string | null;
  created_at: string;
}

export interface CallSummary {
  id: string;
  session_id: string;
  user_id: string;
  summary_text: string | null;
  topics: string[] | null;
  topic_details: Record<string, string> | null;
  mood_detected: string | null;
  retention_days: 30 | 60 | null; // null = keep until user deletes
  retain_until: string | null;
  status: 'pending' | 'generated' | 'failed' | 'opted_out';
  generated_at: string | null;
  created_at: string;
}

export type SafetyAlertState = 'issued' | 'appealed' | 'upheld' | 'overturned';

// User-facing fields only (my_safety_alerts view). No moderation data.
export interface SafetyAlertSafe {
  id: string;
  alert_number: 1 | 2 | 3;
  state: SafetyAlertState;
  appeal_allowed: boolean;
  appeal_status: 'none' | 'pending' | 'approved' | 'rejected';
  appealed_at: string | null;
  appeal_resolved_at: string | null;
  resulted_in_block: boolean;
  created_at: string;
  resolved_at: string | null;
  call_id: string | null;
}

// Generic notice both call participants see (call_safety_notices view).
export interface CallSafetyNoticeRow {
  call_id: string;
  connection_id: string | null;
  alerted_at: string;
}

// Moderation data. Service role only. The app never reads these fields.
export type ModerationCategory =
  | 'ai_abuse_attempt'
  | 'threat'
  | 'sexual_exploitation'
  | 'illegal_activity'
  | 'safety_bypass_attempt'
  | 'harassment'
  | 'voice_misuse'
  | 'other_prohibited';

export type NonProhibitedReason =
  | 'ordinary_disagreement'
  | 'rude_language'
  | 'controversial_opinion'
  | 'benign';

export interface ModerationEvent {
  id: string;
  session_id: string;
  reported_user_id: string;
  source: 'automated_content' | 'user_report' | 'admin_review';
  category: ModerationCategory;
  classification: 'prohibited' | 'not_prohibited';
  non_prohibited_reason: NonProhibitedReason | null;
  confidence: number | null;
  rationale: string | null;
  evidence_ref: string | null;
  review_status: 'pending' | 'confirmed' | 'dismissed' | 'not_actionable';
  alert_id: string | null;
  review_notes: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface Block {
  id: string;
  blocker_id: string;
  blocked_id: string;
  block_type: 'user_initiated' | 'system_permanent';
  reason: string | null;
  created_at: string;
}

export interface UserReport {
  id: string;
  reporter_id: string;
  reported_id: string;
  session_id: string | null;
  connection_id: string | null;
  category: 'inappropriate_content' | 'harassment' | 'impersonation' | 'unwanted_contact' | 'spam' | 'other';
  description: string | null;
  status: 'pending' | 'under_review' | 'resolved' | 'dismissed';
  created_at: string;
  reviewed_at: string | null;
}

// ─── Views (connection-facing, no internal IDs or secrets) ──────────────────

export interface MyVoiceProfile extends VoiceProfileSafe {}

export interface MyShareToken {
  id: string;
  created_at: string;
  expires_at: string;
  is_used: boolean;
  used_at: string | null;
  revoked_at: string | null;
}

export interface ConnectionProfile {
  connection_id: string;
  status: ConnectionStatus;
  direction: 'incoming' | 'outgoing';
  i_am_owner: boolean;
  peer_name: string | null;
  peer_avatar_path: string | null;
  peer_contact_id: string | null;
  peer_about_me: string | null; // only for active connections
  peer_about_character: string | null;
  peer_voice_available: boolean;
  peer_granted_me_voice: boolean;
  my_voice_granted_to_peer: boolean;
  peer_requested_my_voice: boolean;
  my_voice_request_pending: boolean;
  their_voice_access: 'granted' | 'requested' | 'revoked' | 'none';
  my_voice_access: 'granted' | 'requested' | 'revoked' | 'none';
  my_voice_available: boolean;
  created_at: string;
  updated_at: string;
  status_changed_at: string | null;
}

export interface CallHistoryRow {
  call_id: string;
  connection_id: string | null;
  call_type: CallSession['call_type'];
  status: CallStatus;
  direction: 'incoming' | 'outgoing';
  participant_role: CallParticipant['role'];
  join_status: CallParticipant['join_status'];
  peer_name: string | null;
  peer_avatar_path: string | null;
  initiated_at: string;
  connected_at: string | null;
  ended_at: string | null;
  duration_seconds: number | null;
  end_reason: string | null;
  has_summary: boolean;
  other_participant_role: CallParticipant['role'] | null;
  participant_count: number;
  voice_owner_is_me: boolean;
  voice_owner_relationship: 'my_voice' | 'their_voice' | 'unknown';
  safety_state: CallSession['safety_state'];
}

export interface MySafetyAlert extends SafetyAlertSafe {}

// ─── RPC signatures ──────────────────────────────────────────────────────────

export interface CreateShareTokenResult {
  share_token: string; // raw 64-char token, returned once
  token_expires_at: string;
}

export interface PreviewShareTokenResult {
  full_name: string | null;
  avatar_path: string | null;
  about_character: string | null;
  contact_id: string;
}

export interface RpcFunctions {
  create_share_token: { Args: Record<string, never>; Returns: CreateShareTokenResult[] };
  preview_share_token: { Args: { p_token: string }; Returns: PreviewShareTokenResult[] };
  request_connection: { Args: { p_token: string; p_message?: string | null }; Returns: string };
  respond_connection: { Args: { p_connection_id: string; p_approve: boolean }; Returns: 'active' | 'rejected' };
  cancel_connection_request: { Args: { p_connection_id: string }; Returns: 'cancelled' };
  remove_connection: { Args: { p_connection_id: string }; Returns: undefined };
  request_voice_access: { Args: { p_connection_id: string }; Returns: undefined };
  grant_voice_access: { Args: { p_connection_id: string }; Returns: undefined };
  revoke_voice_access: {
    Args: { p_connection_id: string; p_direction: 'my_voice' | 'peer_voice' };
    Returns: undefined;
  };
  start_connection_call: { Args: { p_connection_id: string }; Returns: string };
  end_call: { Args: { p_call_id: string; p_reason?: string }; Returns: undefined };
  create_minute_extension_order: { Args: Record<string, never>; Returns: string };
  reject_connection_call: { Args: { p_call_id: string }; Returns: undefined };
  block_connection: { Args: { p_connection_id: string; p_reason?: string | null }; Returns: undefined };
  unblock_connection: { Args: { p_connection_id: string }; Returns: undefined };
  report_connection: {
    Args: { p_connection_id: string; p_category: string; p_description?: string | null };
    Returns: string;
  };
  submit_appeal: { Args: { p_alert_id: string; p_notes: string }; Returns: undefined };
}
