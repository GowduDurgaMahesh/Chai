import { supabase } from './supabase';
import { BACKEND_URL } from '../config/env';

const BASE_URL = BACKEND_URL;

// ─── TEXT TO SPEECH (via backend — no API key in app) ────────────────────────
// The old open /voice/clone endpoint is removed. Own voice setup goes through
// src/services/voice.ts. The backend /voice/speak needs a login token and
// accepts only a default voice or the caller's own voice.
export async function textToSpeech(
  text: string,
  voiceId: string,
  settings?: {
    stability?: number;
    similarity_boost?: number;
    style?: number;
    use_speaker_boost?: boolean;
  }
): Promise<string> {
  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) throw new Error('Not signed in');

    const response = await fetch(`${BASE_URL}/voice/speak`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ text, voiceId, settings }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({} as any));
      throw new Error(error.error || 'TTS failed');
    }

    const data = await response.json();
    return data.audio;
  } catch (err: any) {
    throw new Error(err.message || 'TTS failed');
  }
}
