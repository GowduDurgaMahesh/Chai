import { useRef, useCallback, useState } from 'react';
import { Audio } from 'expo-av';

type RecorderState = 'idle' | 'requesting' | 'recording' | 'stopped' | 'error';

export function useVoiceRecorder() {
  const recordingRef = useRef<Audio.Recording | null>(null);
  const [state, setState] = useState<RecorderState>('idle');

  const startRecording = useCallback(async () => {
    setState('requesting');
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (!permission.granted) { setState('error'); return; }
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        staysActiveInBackground: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
      });
      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setState('recording');
    } catch (err) {
      setState('error');
    }
  }, []);

  const stopRecording = useCallback(async (): Promise<string | null> => {
    if (!recordingRef.current) return null;
    try {
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;
      setState('stopped');
      if (!uri) return null;
      const response = await fetch(uri);
      const blob = await response.blob();
      return await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (err) {
      setState('error');
      return null;
    }
  }, []);

  return {
    state,
    isRecording: state === 'recording',
    startRecording,
    stopRecording,
  };
}