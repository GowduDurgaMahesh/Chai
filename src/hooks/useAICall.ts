import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PersonaKey, CallTypeKey, Situation,
  PERSONAS, MOODS, buildSystemPrompt,
} from '../constants/callConfig';
import { Message, respondWithVoice, transcribeAudio } from '../services/api';
import { textToSpeech } from '../services/elevenlabs';
import { useAudioPlayer } from './useAudioPlayer';
import { useVoiceRecorder } from './useVoiceRecorder';
import { saveCallHistory } from '../services/supabase';
import { saveCallPattern, getLearnedContext } from '../services/callLearning';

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

const PLAN_LIMITS: Record<PlanType, number> = {
  free: 3 * 60,
  pro: 15 * 60,
  premium: 30 * 60,
};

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

export function useAICall(params: {
  personaKey: PersonaKey;
  situation: Situation;
  moodKey: keyof typeof MOODS;
  callType: CallTypeKey;
  contactId?: string;
  voiceId?: string;
  contactName?: string;
  plan?: PlanType;
}) {
  const {
    personaKey, situation, moodKey,
    callType, contactId, voiceId,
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

  // ─── Build system prompt ──────────────────────────────────────────────────
  useEffect(() => {
    async function loadContext() {
      let learnedContext = '';
      if (contactId) {
        learnedContext = await getLearnedContext(contactId);
      }

      let prompt = buildSystemPrompt(
        personaKey,
        situation,
        moodKey,
        callType,
        learnedContext,
        contactName || ''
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
  }, [contactId, plan]);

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

  const handleTimeLimit = useCallback(async () => {
    stopTimer();
    await stopAudio();
    setCallState((prev) => ({
      ...prev,
      phase: 'ended',
      error: `limit_reached_${plan}`,
    }));
  }, [plan, stopTimer, stopAudio]);

  const startTimer = useCallback(() => {
    timerRef.current = setInterval(async () => {
      durationRef.current += 1;
      setCallState((prev) => ({ ...prev, duration: durationRef.current }));
      if (durationRef.current >= PLAN_LIMITS[plan]) {
        await handleTimeLimit();
      }
    }, 1000);
  }, [plan, handleTimeLimit]);

  // ─── AI turn ──────────────────────────────────────────────────────────────
  const triggerAITurn = useCallback(async (currentMessages: Message[]) => {
    if (!systemPromptRef.current) return;
    setCallState((prev) => ({ ...prev, phase: 'ai_thinking' }));

    try {
      let reply: string = '';
      let audio: string = '';

      if (plan === 'premium' && voiceId) {
        // Premium: cloned voice + max realism
        const chatResponse = await respondWithVoice({
          messages: currentMessages,
          systemPrompt: systemPromptRef.current,
          voice: persona.voice,
        });
        reply = chatResponse.reply;
        audio = await textToSpeech(reply, voiceId, {
          stability: 0.35,
          similarity_boost: 0.85,
          style: 0.75,
          use_speaker_boost: true,
        });
      } else if (plan === 'pro' && voiceId) {
        // Pro: cloned voice
        const chatResponse = await respondWithVoice({
          messages: currentMessages,
          systemPrompt: systemPromptRef.current,
          voice: persona.voice,
        });
        reply = chatResponse.reply;
        audio = await textToSpeech(reply, voiceId, {
          stability: 0.5,
          similarity_boost: 0.75,
          style: 0.5,
          use_speaker_boost: true,
        });
      } else {
        // Free: default ElevenLabs voice via backend
        const response = await respondWithVoice({
          messages: currentMessages,
          systemPrompt: systemPromptRef.current,
          voice: persona.voice,
        });
        reply = response.reply;
        audio = response.audio;
      }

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
  }, [persona.voice, playBase64Audio, voiceId, plan]);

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
  const endCall = useCallback(async () => {
    stopTimer();
    await stopAudio();

    if (contactId && messagesRef.current.length > 0) {
      await saveCallPattern(
        contactId,
        messagesRef.current,
        durationRef.current
      );
    }

    try {
      await saveCallHistory({
        persona: personaKey,
        mood: moodKey,
        situation: situation.label,
        call_type: callType,
        duration: durationRef.current,
      });
    } catch (err) {
      console.log('Could not save call history:', err);
    }

    setCallState((prev) => ({ ...prev, phase: 'ended' }));
  }, [stopTimer, stopAudio, contactId, personaKey, moodKey, situation, callType]);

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
      const { text } = await transcribeAudio(audioBase64, callType);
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
  }, [callState.phase, stopRecording, triggerAITurn, callType]);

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