import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

const SUPABASE_URL = 'https://mqpydooukkwhpwunrnib.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1xcHlkb291a2t3aHB3dW5ybmliIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzk3OTY1NjgsImV4cCI6MjA5NTM3MjU2OH0.JWqaKQSWijbILiWxb5kgOpGtTcGoXxMssMuD86wLXxk';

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

export async function signInWithGoogle() {
  const redirectUrl = 'chai://auth-callback';
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: redirectUrl,
      skipBrowserRedirect: true,
    },
  });
  if (error) throw error;
  return data.url;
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

export async function updateUserProfile(data: { full_name?: string; age?: string }) {
  const { error } = await supabase.auth.updateUser({ data });
  if (error) throw error;
}

// ─── CALL HISTORY ─────────────────────────────────────────────────────────────
export async function saveCallHistory(call: {
  persona: string;
  mood: string;
  situation: string;
  call_type: string;
  duration: number;
  status?: 'completed' | 'missed' | 'cancelled';
  contact_id?: string;
  contact_name?: string;
}) {
  const user = await getCurrentUser();
  if (!user) return;
  const { error } = await supabase
    .from('call_history')
    .insert({
      user_id: user.id,
      status: call.status || 'completed',
      ...call,
    });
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