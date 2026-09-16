import { useEffect, useRef, useCallback } from 'react';
import { Audio } from 'expo-av';
import { getSavedRingtone, playRingtone, stopCurrentRingtone } from '../services/ringtone';

interface UseRingtoneOptions {
  autoPlay?: boolean;
  loop?: boolean;
  volume?: number;
}

export function useRingtone(options: UseRingtoneOptions = {}) {
  const { autoPlay = false, loop = true, volume = 1.0 } = options;
  const soundRef = useRef<Audio.Sound | null>(null);
  const isPlayingRef = useRef(false);

  const play = useCallback(async () => {
    if (isPlayingRef.current) return;
    try {
      const ringtone = await getSavedRingtone();
      const sound = await playRingtone(ringtone.uri, { loop, volume });
      soundRef.current = sound;
      isPlayingRef.current = sound !== null;
    } catch (err) {
      console.log('[useRingtone] Play error:', err);
    }
  }, [loop, volume]);

  const stop = useCallback(async () => {
    isPlayingRef.current = false;
    await stopCurrentRingtone();
    soundRef.current = null;
  }, []);

  useEffect(() => {
    if (autoPlay) play();
    return () => {
      stop();
    };
  }, [autoPlay]);

  return { play, stop };
}