import { useEffect, useRef, useCallback } from 'react';
import { Audio } from 'expo-av';
import { getEffectiveRingtone, playRingtone, stopCurrentRingtone } from '../services/ringtone';

interface UseRingtoneOptions {
  autoPlay?: boolean;
  loop?: boolean;
  volume?: number;
  contactId?: string;
}

export function useRingtone(options: UseRingtoneOptions = {}) {
  const { autoPlay = false, loop = true, volume = 1.0, contactId } = options;
  const soundRef = useRef<Audio.Sound | null>(null);
  const isPlayingRef = useRef(false);

  const play = useCallback(async () => {
    if (isPlayingRef.current) return;
    try {
      // Uses contact-specific ringtone if available, falls back to global
      const ringtone = await getEffectiveRingtone(contactId);
      const sound = await playRingtone(ringtone.uri, { loop, volume });
      soundRef.current = sound;
      isPlayingRef.current = sound !== null;
    } catch (err) {
      console.log('[useRingtone] Play error:', err);
    }
  }, [loop, volume, contactId]);

  const stop = useCallback(async () => {
    isPlayingRef.current = false;
    await stopCurrentRingtone();
    soundRef.current = null;
  }, []);

  useEffect(() => {
    if (autoPlay) play();
    return () => { stop(); };
  }, [autoPlay]);

  return { play, stop };
}