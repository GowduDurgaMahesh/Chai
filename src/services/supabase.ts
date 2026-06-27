import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://mqpydooukkwhpwunrnib.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_JD3-G8SEzcWEP0Vecq4U0g_KMOV4kXn';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// ─── AUTH ─────────────────────────────────────────────────────────────────────
export async function signUp(email: string, password: string, fullName: string) {
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });
  if (error) throw error;
  return data;
}

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw error;
  return data;
}

export async function signOut() {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: 'chai://reset-password',
  });
  if (error) throw error;
}

// ─── CALL HISTORY ─────────────────────────────────────────────────────────────
export async function saveCallHistory(call: {
  persona: string;
  mood: string;
  situation: string;
  call_type: string;
  duration: number;
}) {
  const user = await getCurrentUser();
  if (!user) return;
  const { error } = await supabase
    .from('call_history')
    .insert({ user_id: user.id, ...call });
  if (error) throw error;
}

export async function getCallHistory() {
  const user = await getCurrentUser();
  if (!user) return [];
  const { data, error } = await supabase
    .from('call_history')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return data || [];
}

// ─── SETTINGS ─────────────────────────────────────────────────────────────────
export async function saveSettings(settings: {
  contact_name: string;
  situation: string;
  mood: string;
  relation: string;
}) {
  const user = await getCurrentUser();
  if (!user) return;
  const { error } = await supabase
    .from('settings')
    .upsert({ user_id: user.id, ...settings }, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function getSettings() {
  const user = await getCurrentUser();
  if (!user) return null;
  const { data, error } = await supabase
    .from('settings')
    .select('*')
    .eq('user_id', user.id)
    .single();
  if (error) return null;
  return data;
}