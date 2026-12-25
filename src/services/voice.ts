import { supabase } from './supabase';
import { BACKEND_URL } from '../config/env';

// ─── Own voice management ─────────────────────────────────────────────────────
// A user has one voice profile. Only the owner can see and change it.
//   * Enable / disable: direct owner update of is_enabled (RLS + column grant).
//   * Clone / replace / delete: backend only. The backend checks the login
//     token, stores the sample in the private voice-files bucket, talks to the
//     voice provider and keeps the row in sync.
// Voice IDs and storage paths never reach the app. The app reads the safe
// my_voice_profile view.

export type VoiceCloneStatus = 'none' | 'processing' | 'ready' | 'failed';

export interface MyVoice {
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

// Owner-facing state. Other users never see this. They only get a boolean
// (peer_voice_available) from the connection_profiles view.
export type VoiceState = 'none' | 'processing' | 'active' | 'disabled' | 'failed' | 'deleted';

export function voiceState(voice: MyVoice | null): VoiceState {
  if (!voice) return 'none';
  if (voice.is_deleted) return 'deleted';
  if (voice.clone_status === 'processing') return 'processing';
  if (voice.clone_status === 'failed') return 'failed';
  if (voice.clone_status === 'ready') return voice.is_enabled ? 'active' : 'disabled';
  return 'none';
}

const VOICE_COLUMNS =
  'id, clone_status, is_enabled, is_deleted, duration_seconds, file_size_bytes, consent_confirmed_at, mime_type, disabled_at, created_at, updated_at';

async function authHeader(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('NOT_AUTHENTICATED');
  return { Authorization: `Bearer ${session.access_token}` };
}

async function parseError(response: Response): Promise<Error> {
  const json = await response.json().catch(() => ({} as any));
  const code = json.error || `HTTP_${response.status}`;
  const message = json.message || code;
  const err = new Error(message) as Error & { code?: string };
  err.code = code;
  return err;
}

export async function getMyVoice(): Promise<MyVoice | null> {
  const { data, error } = await supabase
    .from('my_voice_profile')
    .select(VOICE_COLUMNS)
    .maybeSingle();
  if (error) throw error;
  return (data as MyVoice | null) ?? null;
}

// Disable keeps the voice but makes it unavailable. Re-enable makes it
// available again. The database triggers revoke active calls on disable and
// recompute peer availability for connected users.
export async function setVoiceEnabled(enabled: boolean): Promise<MyVoice> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('NOT_AUTHENTICATED');

  const { data, error } = await supabase
    .from('voice_profiles')
    .update({ is_enabled: enabled })
    .eq('user_id', user.id)
    .select(VOICE_COLUMNS)
    .single();
  if (error) throw error;
  return data as MyVoice;
}

export async function cloneOrReplaceMyVoice(params: {
  uri: string;
  mimeType: string;
  consent: boolean;
  replace: boolean;
  durationSeconds?: number | null;
}): Promise<MyVoice> {
  const headers = await authHeader();

  const form = new FormData();
  form.append('consent', params.consent ? 'true' : 'false');
  form.append('replace', params.replace ? 'true' : 'false');
  if (params.durationSeconds != null) {
    form.append('durationSeconds', String(Math.round(params.durationSeconds)));
  }
  form.append('file', {
    uri: params.uri,
    name: `voice-sample.${fileNameExt(params.mimeType)}`,
    type: params.mimeType,
  } as any);

  const response = await fetch(`${BACKEND_URL}/voice/clone`, {
    method: 'POST',
    headers,
    body: form as any,
  });
  if (!response.ok) throw await parseError(response);
  const json = await response.json();
  return json.voice as MyVoice;
}

export async function deleteMyVoice(): Promise<MyVoice> {
  const headers = await authHeader();
  const response = await fetch(`${BACKEND_URL}/voice/delete`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  if (!response.ok) throw await parseError(response);
  const json = await response.json();
  return json.voice as MyVoice;
}

// Preview the saved sample or the cloned voice (owner only).
export async function previewMyVoice(
  kind: 'clone' | 'sample'
): Promise<{ audio: string; mimeType: string }> {
  const headers = await authHeader();
  const response = await fetch(`${BACKEND_URL}/voice/preview`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind }),
  });
  if (!response.ok) throw await parseError(response);
  const json = await response.json();
  return {
    audio: json.audio as string,
    mimeType: (json.mimeType as string) || 'audio/mpeg',
  };
}

export function fileNameExt(mimeType: string): string {
  switch (mimeType) {
    case 'audio/wav':
    case 'audio/x-wav':
      return 'wav';
    case 'audio/mpeg':
    case 'audio/mp3':
      return 'mp3';
    case 'audio/ogg':
      return 'ogg';
    case 'audio/webm':
      return 'webm';
    case 'audio/aac':
      return 'aac';
    case 'audio/mp4':
    case 'audio/m4a':
    case 'audio/x-m4a':
    default:
      return 'm4a';
  }
}

export function mimeForUri(uri: string): string {
  const lower = uri.toLowerCase();
  if (lower.endsWith('.wav')) return 'audio/wav';
  if (lower.endsWith('.mp3')) return 'audio/mpeg';
  if (lower.endsWith('.ogg')) return 'audio/ogg';
  if (lower.endsWith('.webm')) return 'audio/webm';
  if (lower.endsWith('.aac')) return 'audio/aac';
  return 'audio/mp4';
}

export const VOICE_MIME_TYPES = [
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
  'audio/ogg',
  'audio/webm',
];
