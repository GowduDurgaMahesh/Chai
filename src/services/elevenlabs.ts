const ELEVENLABS_API_KEY = 'sk_ded8541baf8cd6802213e6d9ee753225e9c432e4bc9bde86';
const BASE_URL = 'https://api.elevenlabs.io/v1';

// ─── CLONE VOICE ─────────────────────────────────────────────────────────────
export async function cloneVoice(
  name: string,
  fileUri: string,
  description: string
): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description);
    formData.append('files', {
      uri: fileUri,
      name: 'voice_sample.mp3',
      type: 'audio/mpeg',
    } as any);

    const response = await fetch(`${BASE_URL}/voices/add`, {
      method: 'POST',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail?.message || 'Voice cloning failed');
    }

    const data = await response.json();
    return data.voice_id;
  } catch (err: any) {
    throw new Error(err.message || 'Failed to clone voice');
  }
}

// ─── TEXT TO SPEECH ───────────────────────────────────────────────────────────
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
    const response = await fetch(
      `${BASE_URL}/text-to-speech/${voiceId}`,
      {
        method: 'POST',
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          model_id: 'eleven_multilingual_v2',
          voice_settings: {
            stability: settings?.stability ?? 0.5,
            similarity_boost: settings?.similarity_boost ?? 0.75,
            style: settings?.style ?? 0.5,
            use_speaker_boost: settings?.use_speaker_boost ?? true,
          },
        }),
      }
    );

    if (!response.ok) {
      throw new Error('TTS failed');
    }

    const blob = await response.blob();
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (err: any) {
    throw new Error(err.message || 'TTS failed');
  }
}

// ─── GET ALL VOICES ───────────────────────────────────────────────────────────
export async function getVoices(): Promise<any[]> {
  try {
    const response = await fetch(`${BASE_URL}/voices`, {
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
      },
    });
    const data = await response.json();
    return data.voices || [];
  } catch {
    return [];
  }
}

// ─── DELETE VOICE ─────────────────────────────────────────────────────────────
export async function deleteVoice(voiceId: string): Promise<void> {
  try {
    await fetch(`${BASE_URL}/voices/${voiceId}`, {
      method: 'DELETE',
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
      },
    });
  } catch (err) {
    console.log('Could not delete voice:', err);
  }
}