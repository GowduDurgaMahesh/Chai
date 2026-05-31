import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PersonaKey, MoodKey, CallTypeKey, Situation,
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

export interface CallState {
  phase: CallPhase;
  messages: Message[];
  currentTranscript: string;
  duration: number;
  isMuted: boolean;
  isSpeaker: boolean;
  error: string | null;
}

export function useAICall(params: {
  personaKey: PersonaKey;
  situation: Situation;
  moodKey: keyof typeof MOODS;
  callType: CallTypeKey;
  contactId?: string;
  voiceId?: string;
  contactName?: string;
}) {
  const {
    personaKey, situation, moodKey,
    callType, contactId, voiceId, contactName,
  } = params;

  const persona = PERSONAS[personaKey];
  const [systemPrompt, setSystemPrompt] = useState('');

  const [callState, setCallState] = useState<CallState>({
    phase: 'idle',
    messages: [],
    currentTranscript: '',
    duration: 0,
    isMuted: false,
    isSpeaker: true,
    error: null,
  });

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const messagesRef = useRef<Message[]>([]);
  const durationRef = useRef<number>(0);

  // ─── Load learned context and build system prompt ─────────────────────────
  useEffect(() => {
    async function loadContext() {
      let learnedContext = '';
      if (contactId) {
        learnedContext = await getLearnedContext(contactId);
      }
      const prompt = buildSystemPrompt(
        personaKey,
        situation,
        moodKey,
        callType,
        learnedContext,
        contactName || ''
      );
      setSystemPrompt(prompt);
    }
    loadContext();
  }, [contactId]);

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

  const startTimer = useCallback(() => {
    timerRef.current = setInterval(() => {
      durationRef.current += 1;
      setCallState((prev) => ({ ...prev, duration: durationRef.current }));
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // ─── AI turn ─────────────────────────────────────────────────────────────
  const triggerAITurn = useCallback(async (currentMessages: Message[]) => {
    if (!systemPrompt) return;
    setCallState((prev) => ({ ...prev, phase: 'ai_thinking' }));

    try {
      let reply: string;
      let audio: string;

      if (voiceId) {
        // Use ElevenLabs cloned voice
        const chatResponse = await respondWithVoice({
          messages: currentMessages,
          systemPrompt,
          voice: persona.voice,
        });
        reply = chatResponse.reply;
        audio = await textToSpeech(reply, voiceId);
      } else {
        // Use OpenAI TTS
        const response = await respondWithVoice({
          messages: currentMessages,
          systemPrompt,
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
      setCallState((prev) => ({
        ...prev,
        phase: 'ended',
        error: 'Connection lost. Please try again.',
      }));
    }
  }, [systemPrompt, persona.voice, playBase64Audio, voiceId]);

  // Auto trigger AI in listen mode
  useEffect(() => {
    if (callState.phase === 'ai_thinking' && callType === 'listen') {
      const timeout = setTimeout(() => {
        triggerAITurn(messagesRef.current);
      }, 1200);
      return () => clearTimeout(timeout);
    }
  }, [callState.phase, callType, triggerAITurn]);

  // ─── Start call ──────────────────────────────────────────────────────────
  const startCall = useCallback(() => {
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
    });

    setTimeout(() => {
      setCallState((prev) => ({ ...prev, phase: 'connected' }));
      startTimer();
      setTimeout(() => { triggerAITurn([]); }, 800);
    }, 3000);
  }, [startTimer, triggerAITurn]);

  // ─── End call ────────────────────────────────────────────────────────────
  const endCall = useCallback(async () => {
    stopTimer();
    await stopAudio();

    // Save call pattern for learning
    if (contactId && messagesRef.current.length > 0) {
      await saveCallPattern(
        contactId,
        messagesRef.current,
        durationRef.current
      );
    }

    // Save call history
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
      const { text } = await transcribeAudio(audioBase64);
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
  }, [callState.phase, stopRecording, triggerAITurn]);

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