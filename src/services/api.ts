import axios from 'axios';
import { BACKEND_URL } from '../config/env';
import { supabase } from './supabase';

const BASE_URL = BACKEND_URL;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

async function authHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) {
    const err = new Error('NOT_AUTHENTICATED') as Error & { code?: string };
    err.code = 'NOT_AUTHENTICATED';
    throw err;
  }
  return { Authorization: `Bearer ${session.access_token}` };
}

export interface Message {
  role: 'user' | 'assistant';
  content: string;
}

// The backend checks the login token and the active call session before it
// speaks. The call id comes from start_connection_call on the server.
export async function respondWithVoice(payload: {
  messages: Message[];
  systemPrompt: string;
  voice: string;
  callId: string;
  cacheKey?: string;
}): Promise<{ reply: string; audio: string }> {
  const headers = await authHeaders();
  const response = await api.post('/respond', payload, { headers });
  return response.data;
}

export async function transcribeAudio(
  audioBase64: string,
  callType: string,
  callId: string
): Promise<{ text: string }> {
  const headers = await authHeaders();
  const response = await api.post(
    '/transcribe',
    { audioBase64, callType, callId },
    { headers }
  );
  return response.data;
}

export async function summarizeCall(payload: {
  callId: string;
  messages: Message[];
}): Promise<{
  id: string;
  summary_text: string | null;
  topics: string[] | null;
  topic_details: Record<string, string> | null;
  mood_detected: string | null;
}> {
  const headers = await authHeaders();
  const response = await api.post('/calls/summarize', payload, { headers });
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
  const headers = await authHeaders();
  const response = await api.post(
    '/limit-message',
    { voice, plan, limitType },
    { headers }
  );
  return response.data;
}

export default api;
