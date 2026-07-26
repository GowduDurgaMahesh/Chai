const BASE_URL = 'https://chai-jskq.onrender.com';

// ─── CLONE VOICE (via backend — no API key in app) ───────────────────────────
export async function cloneVoice(
  name: string,
  fileUri: string,
  description: string
): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('file', {
      uri: fileUri,
      name: 'voice_sample.mp3',
      type: 'audio/mpeg',
    } as any);

    const response = await fetch(`${BASE_URL}/voice/clone`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Voice cloning failed');
    }

    const data = await response.json();
    return data.voice_id;
  } catch (err: any) {
    throw new Error(err.message || 'Failed to clone voice');
  }
}

// ─── TEXT TO SPEECH (via backend — no API key in app) ────────────────────────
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
    const response = await fetch(`${BASE_URL}/voice/speak`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voiceId, settings }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'TTS failed');
    }

    const data = await response.json();
    return data.audio;
  } catch (err: any) {
    throw new Error(err.message || 'TTS failed');
  }
}