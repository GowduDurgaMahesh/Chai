import { useRef, useCallback } from 'react';
import { Audio } from 'expo-av';

export function useRingtone() {
  const soundRef = useRef<Audio.Sound | null>(null);
  const isPlayingRef = useRef(false);

  const playRingtone = useCallback(async () => {
    if (isPlayingRef.current) return;
    isPlayingRef.current = true;

    try {
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: false,
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: false,
        playThroughEarpieceAndroid: false,
      });

      const ringPattern = async () => {
        if (!isPlayingRef.current) return;

        try {
          const { sound } = await Audio.Sound.createAsync(
            // Google's free ringtone sound
            { uri: 'https://actions.google.com/sounds/v1/alarms/phone_alerts_and_rings.ogg' },
            { shouldPlay: true, volume: 1.0 }
          );
          soundRef.current = sound;

          sound.setOnPlaybackStatusUpdate((status) => {
            if (status.isLoaded && status.didJustFinish) {
              sound.unloadAsync();
              soundRef.current = null;
              // Pause between rings
              if (isPlayingRef.current) {
                setTimeout(() => {
                  if (isPlayingRef.current) ringPattern();
                }, 1000);
              }
            }
          });
        } catch (err) {
          console.log('[Ringtone] Play error:', err);
        }
      };

      ringPattern();
    } catch (err) {
      console.log('[Ringtone] Setup error:', err);
    }
  }, []);

  const stopRingtone = useCallback(async () => {
    isPlayingRef.current = false;

    if (soundRef.current) {
      try {
        await soundRef.current.stopAsync();
        await soundRef.current.unloadAsync();
      } catch {}
      soundRef.current = null;
    }
  }, []);

  return { playRingtone, stopRingtone };
}