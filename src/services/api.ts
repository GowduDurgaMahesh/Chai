import axios from 'axios';

const BASE_URL = __DEV__ ? 'http://10.0.2.2:3001' : 'https://your-production-url.com';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export async function respondWithVoice(payload: {
  messages: Message[];
  systemPrompt: string;
  voice: string;
}): Promise<{ reply: string; audio: string }> {
  const response = await api.post('/respond', payload);
  return response.data;
}

export async function transcribeAudio(audioBase64: string): Promise<{ text: string }> {
  const response = await api.post('/transcribe', { audioBase64 });
  return response.data;
}

export async function pingBackend(): Promise<boolean> {
  try {
    await api.get('/ping');
    return true;
  } catch {
    return false;
  }
}

export default api;