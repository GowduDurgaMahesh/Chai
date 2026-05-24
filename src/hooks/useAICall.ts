import { useCallback, useEffect, useRef, useState } from 'react';
import { PersonaKey, MoodKey, CallTypeKey, Situation, PERSONAS, MOODS, buildSystemPrompt, formatCallDuration } from '../constants/callConfig';
import { Message, respondWithVoice, transcribeAudio } from '../services/api';
import { useAudioPlayer } from './useAudioPlayer';
import { useVoiceRecorder } from './useVoiceRecorder';

export type CallPhase = 'idle' | 'dialing' | 'connected' | 'ai_thinking' | 'ai_speaking' | 'user_turn' | 'user_speaking' | 'user_thinking' | 'ended';

export interface CallState {
  phase: CallPhase;
  messages: Message[];
  currentTranscript: string;
  duration: number;
  isMuted: boolean;
  isSpeaker: boolean;
  error: string | null;
}

export function useAICall(params: { personaKey: PersonaKey; situation: Situation; moodKey: keyof typeof MOODS; callType: CallTypeKey }) {
  const { personaKey, situation, moodKey, callType } = params;
  const persona = PERSONAS[personaKey];
  const systemPrompt = buildSystemPrompt(personaKey, situation, moodKey, callType);
  const [callState, setCallState] = useState<CallState>({
    phase: 'idle', messages: [], currentTranscript: '', duration: 0, isMuted: false, isSpeaker: true, error: null,
  });
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const messagesRef = useRef<Message[]>([]);

  const onAudioFinished = useCallback(() => {
    setCallState((prev) => {
      if (prev.phase !== 'ai_speaking') return prev;
      return { ...prev, phase: callType === 'talk' ? 'user_turn' : 'ai_thinking' };
    });
  }, [callType]);

  const { isSpeaking, playBase64Audio, stopAudio } = useAudioPlayer(onAudioFinished);
  const { isRecording, startRecording, stopRecording } = useVoiceRecorder();

  const startTimer = useCallback(() => {
    timerRef.current = setInterval(() => {
      setCallState((prev) => ({ ...prev, duration: prev.duration + 1 }));
    }, 1000);
  }, []);

  const stopTimer = useCallback(() => {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }, []);

  const triggerAITurn = useCallback(async (currentMessages: Message[]) => {
    setCallState((prev) => ({ ...prev, phase: 'ai_thinking' }));
    try {
      const { reply, audio } = await respondWithVoice({
        messages: currentMessages,
        systemPrompt,
        voice: persona.voice,
      });
      const newMessages: Message[] = [...currentMessages, { role: 'assistant', content: reply }];
      messagesRef.current = newMessages;
      setCallState((prev) => ({ ...prev, phase: 'ai_speaking', messages: newMessages, currentTranscript: reply }));
      await playBase64Audio(audio);
    } catch (err) {
      setCallState((prev) => ({ ...prev, phase: 'ended', error: 'Connection lost.' }));
    }
  }, [systemPrompt, persona.voice, playBase64Audio]);

  useEffect(() => {
    if (callState.phase === 'ai_thinking' && callType === 'listen') {
      const timeout = setTimeout(() => { triggerAITurn(messagesRef.current); }, 1200);
      return () => clearTimeout(timeout);
    }
  }, [callState.phase, callType, triggerAITurn]);

  const startCall = useCallback(() => {
    messagesRef.current = [];
    setCallState({ phase: 'dialing', messages: [], currentTranscript: '', duration: 0, isMuted: false, isSpeaker: true, error: null });
    setTimeout(() => {
      setCallState((prev) => ({ ...prev, phase: 'connected' }));
      startTimer();
      setTimeout(() => { triggerAITurn([]); }, 800);
    }, 3000);
  }, [startTimer, triggerAITurn]);

  const endCall = useCallback(async () => {
    stopTimer();
    await stopAudio();
    setCallState((prev) => ({ ...prev, phase: 'ended' }));
  }, [stopTimer, stopAudio]);

  useEffect(() => { return () => { stopTimer(); stopAudio(); }; }, []);

  const toggleMute = useCallback(() => { setCallState((prev) => ({ ...prev, isMuted: !prev.isMuted })); }, []);
  const toggleSpeaker = useCallback(() => { setCallState((prev) => ({ ...prev, isSpeaker: !prev.isSpeaker })); }, []);

  const startUserSpeaking = useCallback(async () => {
    if (callState.phase !== 'user_turn') return;
    setCallState((prev) => ({ ...prev, phase: 'user_speaking' }));
    await startRecording();
  }, [callState.phase, startRecording]);

  const stopUserSpeaking = useCallback(async () => {
    if (callState.phase !== 'user_speaking') return;
    setCallState((prev) => ({ ...prev, phase: 'user_thinking' }));
    const audioBase64 = await stopRecording();
    if (!audioBase64) { setCallState((prev) => ({ ...prev, phase: 'user_turn' })); return; }
    try {
      const { text } = await transcribeAudio(audioBase64);
      if (!text.trim()) { setCallState((prev) => ({ ...prev, phase: 'user_turn' })); return; }
      const newMessages: Message[] = [...messagesRef.current, { role: 'user', content: text }];
      messagesRef.current = newMessages;
      setCallState((prev) => ({ ...prev, messages: newMessages, currentTranscript: text }));
      await triggerAITurn(newMessages);
    } catch {
      setCallState((prev) => ({ ...prev, phase: 'user_turn' }));
    }
  }, [callState.phase, stopRecording, triggerAITurn]);

  return { callState, startCall, endCall, toggleMute, toggleSpeaker, startUserSpeaking, stopUserSpeaking };
}