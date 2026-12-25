import { createClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  SUPABASE_URL, SUPABASE_ANON_KEY, APP_SCHEME, requireEnv,
} from '../config/env';

const supabaseUrl = requireEnv('EXPO_PUBLIC_SUPABASE_URL', SUPABASE_URL);
const supabaseAnonKey = requireEnv('EXPO_PUBLIC_SUPABASE_ANON_KEY', SUPABASE_ANON_KEY);

export const AUTH_REDIRECT_URL = `${APP_SCHEME}://auth-callback`;
export const RESET_REDIRECT_URL = `${APP_SCHEME}://reset-password`;

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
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
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: AUTH_REDIRECT_URL,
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
    redirectTo: RESET_REDIRECT_URL,
  });
  if (error) throw error;
}

export async function updateUserProfile(data: { full_name?: string; age?: string }) {
  const { error } = await supabase.auth.updateUser({ data });
  if (error) throw error;
}

// Call history and call writes live in src/services/connections.ts.
// The old call_history insert helper and the old settings helpers are removed:
// call_history is a read-only view and settings was renamed to settings_legacy.
