import axios from 'axios';
import { BACKEND_URL } from '../config/env';

const BASE_URL = BACKEND_URL;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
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
  cacheKey?: string;
}): Promise<{ reply: string; audio: string }> {
  const response = await api.post('/respond', payload);
  return response.data;
}

export async function transcribeAudio(
  audioBase64: string,
  callType: string = 'talk'
): Promise<{ text: string }> {
  const response = await api.post('/transcribe', { audioBase64, callType });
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

export async function getLimitMessage(
  voice: string,
  plan: string,
  limitType: string
): Promise<{ message: string; audio: string }> {
  const response = await api.post('/limit-message', { voice, plan, limitType });
  return response.data;
}

export default api;
