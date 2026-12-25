// App configuration from the .env file (EXPO_PUBLIC_* values).
// Server secrets (AI keys, service role key) must never be put here.
// They stay in backend/.env only.

export const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL || '').trim();
export const SUPABASE_ANON_KEY = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '').trim();
export const BACKEND_URL = (process.env.EXPO_PUBLIC_BACKEND_URL || '').trim().replace(/\/+$/, '');
export const SHARE_BASE_URL = (
  process.env.EXPO_PUBLIC_SHARE_BASE_URL ||
  (BACKEND_URL ? `${BACKEND_URL}/share` : '')
).trim().replace(/\/+$/, '');
export const APP_SCHEME = (process.env.EXPO_PUBLIC_APP_SCHEME || 'chai').trim();

export function requireEnv(name: string, value: string): string {
  if (!value) {
    throw new Error(`Missing ${name}. Add it to the .env file.`);
  }
  return value;
}
