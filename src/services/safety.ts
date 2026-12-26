import { supabase } from './supabase';

// Safety alerts: user-facing reads and the appeal action only.
// The app never reads moderation_events or the raw safety_alerts table.
// Both views hide moderation data, other users and private conversation text.

export type SafetyAlertState = 'issued' | 'appealed' | 'upheld' | 'overturned';
export type SafetyAppealStatus = 'none' | 'pending' | 'approved' | 'rejected';

export interface MySafetyAlert {
  id: string;
  alert_number: 1 | 2 | 3;
  state: SafetyAlertState;
  appeal_allowed: boolean;
  appeal_status: SafetyAppealStatus;
  appealed_at: string | null;
  appeal_resolved_at: string | null;
  resulted_in_block: boolean;
  created_at: string;
  resolved_at: string | null;
  call_id: string | null;
}

export interface CallSafetyNotice {
  call_id: string;
  connection_id: string | null;
  alerted_at: string;
}

const ALERT_COLUMNS =
  'id, alert_number, state, appeal_allowed, appeal_status, appealed_at, ' +
  'appeal_resolved_at, resulted_in_block, created_at, resolved_at, call_id';

// Keep the server error code so the screen can show a local message.
function rpcError(error: any): Error & { code?: string } {
  const raw = String(error?.message || 'UNKNOWN');
  const match = raw.match(/[A-Z][A-Z_]{3,}/);
  const code = match ? match[0] : 'UNKNOWN';
  const err = new Error(code) as Error & { code?: string };
  err.code = code;
  return err;
}

export async function getMySafetyAlerts(): Promise<MySafetyAlert[]> {
  const { data, error } = await supabase
    .from('my_safety_alerts')
    .select(ALERT_COLUMNS)
    .order('created_at', { ascending: false });
  if (error) throw rpcError(error);
  return (data ?? []) as unknown as MySafetyAlert[];
}

// One generic notice for a call. Both participants get the same row.
export async function getCallSafetyNotice(callId: string): Promise<CallSafetyNotice | null> {
  const { data, error } = await supabase
    .from('call_safety_notices')
    .select('call_id, connection_id, alerted_at')
    .eq('call_id', callId)
    .limit(1);
  if (error) throw rpcError(error);
  const rows = (data ?? []) as unknown as CallSafetyNotice[];
  return rows[0] ?? null;
}

// Notices for all calls of one connection, keyed by call id.
export async function getConnectionSafetyNotices(
  connectionId: string
): Promise<Record<string, CallSafetyNotice>> {
  const { data, error } = await supabase
    .from('call_safety_notices')
    .select('call_id, connection_id, alerted_at')
    .eq('connection_id', connectionId);
  if (error) throw rpcError(error);
  const map: Record<string, CallSafetyNotice> = {};
  for (const row of (data ?? []) as unknown as CallSafetyNotice[]) {
    map[row.call_id] = row;
  }
  return map;
}

// Appeal an alert. Only the owner of alert 1 or 2 can do this, and only once.
export async function submitSafetyAppeal(alertId: string, notes: string): Promise<void> {
  const { error } = await supabase.rpc('submit_appeal', {
    p_alert_id: alertId,
    p_notes: notes,
  });
  if (error) throw rpcError(error);
}
