import { supabase } from './supabase';
import { BACKEND_URL } from '../config/env';

// ─── Own profile + profile photo + AI About Me draft ─────────────────────────
// All reads and writes go through RLS. A user can only read and change their
// own profile row. The avatar bucket is public-read and owner-write.

const AVATAR_BUCKET = 'avatars';

export interface MyProfile {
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

export interface ProfilePatch {
  full_name?: string;
  about_me?: string | null;
  about_character?: string | null;
  avatar_path?: string | null;
}

const PROFILE_COLUMNS =
  'id, full_name, avatar_path, contact_id, about_me, about_character, memory_opt_in, memory_text, push_token, is_active, is_permanently_blocked, created_at, updated_at';

async function requireUserId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('NOT_AUTHENTICATED');
  return user.id;
}

export async function getMyProfile(): Promise<MyProfile | null> {
  const uid = await requireUserId();
  const { data, error } = await supabase
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', uid)
    .maybeSingle();
  if (error) throw error;
  return (data as MyProfile | null) ?? null;
}

export async function updateMyProfile(patch: ProfilePatch): Promise<MyProfile> {
  const uid = await requireUserId();
  const clean: Record<string, unknown> = {};
  if (patch.full_name !== undefined) clean.full_name = patch.full_name.trim();
  if (patch.about_me !== undefined) clean.about_me = patch.about_me;
  if (patch.about_character !== undefined) clean.about_character = patch.about_character;
  if (patch.avatar_path !== undefined) clean.avatar_path = patch.avatar_path;

  const { data, error } = await supabase
    .from('profiles')
    .update(clean)
    .eq('id', uid)
    .select(PROFILE_COLUMNS)
    .single();
  if (error) throw error;
  return data as MyProfile;
}

export function getAvatarPublicUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const { data } = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path);
  return data?.publicUrl ?? null;
}

function extForMime(mimeType: string): string {
  if (mimeType === 'image/png') return 'png';
  if (mimeType === 'image/webp') return 'webp';
  return 'jpg';
}

// Upload a new profile photo, save the path, then remove the old file.
export async function uploadMyAvatar(
  uri: string,
  mimeType: string
): Promise<{ path: string; publicUrl: string }> {
  const uid = await requireUserId();
  const current = await getMyProfile();
  const oldPath = current?.avatar_path || null;

  const res = await fetch(uri);
  const body = await res.arrayBuffer();

  const ext = extForMime(mimeType);
  const path = `${uid}/avatar-${Date.now()}.${ext}`;

  const { error: upErr } = await supabase.storage
    .from(AVATAR_BUCKET)
    .upload(path, body, { contentType: mimeType, upsert: false });
  if (upErr) throw upErr;

  try {
    await updateMyProfile({ avatar_path: path });
  } catch (err) {
    await supabase.storage.from(AVATAR_BUCKET).remove([path]);
    throw err;
  }

  if (oldPath && oldPath !== path) {
    await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
  }

  const publicUrl = getAvatarPublicUrl(path);
  if (!publicUrl) throw new Error('AVATAR_URL_FAILED');
  return { path, publicUrl };
}

export async function removeMyAvatar(): Promise<void> {
  const current = await getMyProfile();
  const oldPath = current?.avatar_path || null;
  await updateMyProfile({ avatar_path: null });
  if (oldPath) {
    await supabase.storage.from(AVATAR_BUCKET).remove([oldPath]);
  }
}

// Ask the backend for an About Me draft. The backend reads only full_name,
// about_me and about_character from the database. Private AI memory
// (memory_text) is never read or sent. The draft is not saved here.
export async function requestAboutMeDraft(): Promise<string> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('NOT_AUTHENTICATED');

  const response = await fetch(`${BACKEND_URL}/profile/expand-about`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify({}),
  });

  const json = await response.json().catch(() => ({} as any));
  if (!response.ok || typeof json.draft !== 'string' || !json.draft.trim()) {
    throw new Error(json.message || json.error || 'AI_DRAFT_FAILED');
  }
  return json.draft.trim();
}
