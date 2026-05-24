import { useRef, useCallback, useState } from 'react';
import { Audio } from 'expo-av';

type PlayerState = 'idle' | 'loading' | 'playing' | 'finished' | 'error';

export function useAudioPlayer(onFinished?: () => void) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [state, setState] = useState<PlayerState>('idle');

  const stopAudio = useCallback(async () => {
    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {}
      soundRef.current = null;
    }
    setState('idle');
  }, []);

  const playBase64Audio = useCallback(async (base64: string) => {
    await stopAudio();
    setState('loading');
    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });
      const { sound } = await Audio.Sound.createAsync(
        { uri: `data:audio/mp3;base64,${base64}` },
        { shouldPlay: true, volume: 1.0 }
      );
      soundRef.current = sound;
      setState('playing');
      sound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setState('finished');
          soundRef.current = null;
          onFinished?.();
        }
      });
    } catch (err) {
      setState('error');
      onFinished?.();
    }
  }, [stopAudio, onFinished]);

  return {
    state,
    isSpeaking: state === 'playing',
    playBase64Audio,
    stopAudio,
  };
}