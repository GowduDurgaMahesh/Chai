import * as WebBrowser from 'expo-web-browser';
import { signInWithGoogle } from './supabase';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

export async function performGoogleSignIn(): Promise<boolean> {
  try {
    const authUrl = await signInWithGoogle();
    if (!authUrl) throw new Error('Could not start Google sign-in');

    const result = await WebBrowser.openAuthSessionAsync(
      authUrl,
      'chai://auth-callback'
    );

    if (result.type === 'success' && result.url) {
      const url = result.url;

      // Extract tokens from the callback URL fragment
      const hashPart = url.split('#')[1];
      if (hashPart) {
        const params = new URLSearchParams(hashPart);
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');

        if (accessToken && refreshToken) {
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
          if (error) throw error;
          return true;
        }
      }
      throw new Error('No session tokens found in callback');
    }

    return false; // user cancelled
  } catch (err: any) {
    console.log('[GoogleAuth] Error:', err.message);
    throw err;
  }
}