import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PersonaKey, CallTypeKey, Situation,
  PERSONAS, MOODS, buildSystemPrompt,
} from '../constants/callConfig';
import { Message, respondWithVoice, transcribeAudio } from '../services/api';
import { useAudioPlayer } from './useAudioPlayer';
import { useVoiceRecorder } from './useVoiceRecorder';
import { endConnectionCall, getCallRecord, getConnectionCallContext, CALL_LIMITS, CallHistoryItem } from '../services/connections';
import { summarizeCall } from '../services/api';

export type CallPhase =
  | 'idle'
  | 'dialing'
  | 'connected'
  | 'ai_thinking'
  | 'ai_speaking'
  | 'user_turn'
  | 'user_speaking'
  | 'user_thinking'
  | 'ended';

export type PlanType = 'free' | 'pro' | 'premium';

export interface CallState {
  phase: CallPhase;
  messages: Message[];
  currentTranscript: string;
  duration: number;
  isMuted: boolean;
  isSpeaker: boolean;
  error: string | null;
  plan: PlanType;
}

const PREMIUM_PROMPT_ADDON = `
You are extremely human-like. Add these naturally:
- Occasional "hmm", "uh", "you know" filler words
- Short laughs like "haha" when appropriate
- Express emotions: excitement, worry, warmth, sadness
- Pause with "..." when thinking
- Ask follow-up questions showing you genuinely care
- Reference things said earlier in the conversation
- Use incomplete sentences naturally
Sound exactly like a real phone call with a real person.
`;

const PRO_PROMPT_ADDON = `
Sound natural and human-like. Use occasional filler words.
Express emotions clearly. Ask caring follow-up questions.
`;

// The call session is created on the server by start_connection_call before
// this hook starts. This hook ends that session through end_call.
export function useAICall(params: {
  personaKey: PersonaKey;
  situation: Situation;
  moodKey: keyof typeof MOODS;
  callType: CallTypeKey;
  connectionId?: string;
  callId: string;
  contactName?: string;
  plan?: PlanType;
}) {
  const {
    personaKey, situation, moodKey,
    callType, connectionId, callId,
    contactName, plan = 'free',
  } = params;

  const persona = PERSONAS[personaKey];
  const systemPromptRef = useRef<string>('');
  const [promptReady, setPromptReady] = useState(false);

  const [callState, setCallState] = useState<CallState>({
    phase: 'idle',
    messages: [],
    currentTranscript: '',
    duration: 0,
    isMuted: false,
    isSpeaker: true,
    error: null,
    plan,
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const messagesRef = useRef<Message[]>([]);
  const durationRef = useRef<number>(0);
  const endedRef = useRef(false);
  const summaryRequestedRef = useRef(false);

  // ─── Build system prompt ──────────────────────────────────────────────────
  useEffect(() => {
    async function loadContext() {
      const { contactName: peerName, context } = await getConnectionCallContext(connectionId);

      let prompt = buildSystemPrompt(
        personaKey,
        situation,
        moodKey,
        callType,
        context,
        contactName || peerName || ''
      );

      if (plan === 'premium') {
        prompt += PREMIUM_PROMPT_ADDON;
      } else if (plan === 'pro') {
        prompt += PRO_PROMPT_ADDON;
      }

      systemPromptRef.current = prompt;
      setPromptReady(true);
    }
    loadContext();
  }, [connectionId, plan]);

  const onAudioFinished = useCallback(() => {
    setCallState((prev) => {
      if (prev.phase !== 'ai_speaking') return prev;
      return {
        ...prev,
        phase: callType === 'talk' ? 'user_turn' : 'ai_thinking',
      };
    });
  }, [callType]);

  const { playBase64Audio, stopAudio } = useAudioPlayer(onAudioFinished);
  const { startRecording, stopRecording } = useVoiceRecorder();

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const limitSeconds = CALL_LIMITS[plan];

  // Make a private AI summary from the call transcript in memory, once per
  // call. The transcript is never stored.
  const generateSummary = useCallback(() => {
    if (!callId || summaryRequestedRef.current || messagesRef.current.length < 2) return;
    summaryRequestedRef.current = true;
    const messages = messagesRef.current;
    (async () => {
      try {
        await summarizeCall({ callId, messages });
      } catch (err) {
        console.log('[useAICall] Could not generate summary:', err);
      }
    })();
  }, [callId]);

  const handleTimeLimit = useCallback(async () => {
    stopTimer();
    await stopAudio();
    generateSummary();
    setCallState((prev) => ({
      ...prev,
      phase: 'ended',
      error: `limit_reached_${plan}`,
    }));
  }, [plan, stopTimer, stopAudio, generateSummary]);

  const startTimer = useCallback(() => {
    timerRef.current = setInterval(async () => {
      durationRef.current += 1;
      setCallState((prev) => ({ ...prev, duration: durationRef.current }));
      if (durationRef.current >= limitSeconds) {
        await handleTimeLimit();
      }
    }, 1000);
  }, [limitSeconds, handleTimeLimit]);

  // ─── AI turn ──────────────────────────────────────────────────────────────
  const triggerAITurn = useCallback(async (currentMessages: Message[]) => {
    if (!systemPromptRef.current) return;
    setCallState((prev) => ({ ...prev, phase: 'ai_thinking' }));

    try {
      // The backend returns text and audio with a built-in voice. A person's
      // own voice is never fetched into the app.
      const response = await respondWithVoice({
        messages: currentMessages,
        systemPrompt: systemPromptRef.current,
        voice: persona.voice,
        callId,
      });
      const reply = response.reply;
      const audio = response.audio;

      const newMessages: Message[] = [
        ...currentMessages,
        { role: 'assistant', content: reply },
      ];
      messagesRef.current = newMessages;

      setCallState((prev) => ({
        ...prev,
        phase: 'ai_speaking',
        messages: newMessages,
        currentTranscript: reply,
      }));

      await playBase64Audio(audio);
    } catch (err) {
      console.log('[useAICall] Error:', err);
      setCallState((prev) => ({
        ...prev,
        phase: 'ended',
        error: 'Connection lost. Please try again.',
      }));
    }
  }, [persona.voice, playBase64Audio, callId]);

  // Auto trigger AI in listen mode
  useEffect(() => {
    if (callState.phase === 'ai_thinking' && callType === 'listen') {
      const timeout = setTimeout(() => {
        triggerAITurn(messagesRef.current);
      }, 1200);
      return () => clearTimeout(timeout);
    }
  }, [callState.phase, callType, triggerAITurn]);

  // ─── Begin call ───────────────────────────────────────────────────────────
  const beginCall = useCallback(() => {
    messagesRef.current = [];
    durationRef.current = 0;
    summaryRequestedRef.current = false;
    setCallState({
      phase: 'dialing',
      messages: [],
      currentTranscript: '',
      duration: 0,
      isMuted: false,
      isSpeaker: true,
      error: null,
      plan,
    });

    setTimeout(() => {
      setCallState((prev) => ({ ...prev, phase: 'connected' }));
      startTimer();
      setTimeout(() => { triggerAITurn([]); }, 800);
    }, 3000);
  }, [startTimer, triggerAITurn, plan]);

  // ─── Start call ───────────────────────────────────────────────────────────
  const startCall = useCallback(() => {
    if (!promptReady) {
      const interval = setInterval(() => {
        if (systemPromptRef.current) {
          clearInterval(interval);
          beginCall();
        }
      }, 100);
      return;
    }
    beginCall();
  }, [promptReady, beginCall]);

  // ─── End call ─────────────────────────────────────────────────────────────
  const endCall = useCallback(async (): Promise<CallHistoryItem | null> => {
    stopTimer();
    await stopAudio();

    if (!endedRef.current && callId) {
      endedRef.current = true;
      try {
        await endConnectionCall(callId, 'user_hangup');
      } catch (err) {
        console.log('[useAICall] Could not end call session:', err);
      }
    }

    generateSummary();

    let record: CallHistoryItem | null = null;
    if (callId) {
      try {
        record = await getCallRecord(callId);
      } catch (err) {
        console.log('[useAICall] Could not load call record:', err);
      }
    }

    setCallState((prev) => ({ ...prev, phase: 'ended' }));
    return record;
  }, [stopTimer, stopAudio, callId, generateSummary]);

  useEffect(() => {
    return () => {
      stopTimer();
      stopAudio();
    };
  }, []);

  const toggleMute = useCallback(() => {
    setCallState((prev) => ({ ...prev, isMuted: !prev.isMuted }));
  }, []);

  const toggleSpeaker = useCallback(() => {
    setCallState((prev) => ({ ...prev, isSpeaker: !prev.isSpeaker }));
  }, []);

  const startUserSpeaking = useCallback(async () => {
    if (callState.phase !== 'user_turn') return;
    setCallState((prev) => ({ ...prev, phase: 'user_speaking' }));
    await startRecording();
  }, [callState.phase, startRecording]);

  const stopUserSpeaking = useCallback(async () => {
    if (callState.phase !== 'user_speaking') return;
    setCallState((prev) => ({ ...prev, phase: 'user_thinking' }));

    const audioBase64 = await stopRecording();
    if (!audioBase64) {
      setCallState((prev) => ({ ...prev, phase: 'user_turn' }));
      return;
    }

    try {
      const { text } = await transcribeAudio(audioBase64, callType, callId);
      if (!text.trim()) {
        setCallState((prev) => ({ ...prev, phase: 'user_turn' }));
        return;
      }
      const newMessages: Message[] = [
        ...messagesRef.current,
        { role: 'user', content: text },
      ];
      messagesRef.current = newMessages;
      setCallState((prev) => ({
        ...prev,
        messages: newMessages,
        currentTranscript: text,
      }));
      await triggerAITurn(newMessages);
    } catch {
      setCallState((prev) => ({ ...prev, phase: 'user_turn' }));
    }
  }, [callState.phase, stopRecording, triggerAITurn, callType, callId]);

  return {
    callState,
    startCall,
    endCall,
    toggleMute,
    toggleSpeaker,
    startUserSpeaking,
    stopUserSpeaking,
  };
}
