import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const RINGTONE_KEY = 'selected_ringtone';
export const DEFAULT_RINGTONE_ID = 'default';

export interface RingtoneOption {
  id: string;
  name: string;
  uri: string;
}

// ─── Reliable free audio URLs (hosted on GitHub/CDN) ─────────────────────────
// Using publicly available royalty-free audio files
export const RINGTONES: RingtoneOption[] = [
  {
    id: 'default',
    name: 'Default',
    uri: 'https://www.soundjay.com/phone/sounds/telephone-ring-01a.mp3',
  },
  {
    id: 'classic_bell',
    name: 'Classic Bell',
    uri: 'https://www.soundjay.com/phone/sounds/telephone-ring-02.mp3',
  },
  {
    id: 'digital_wave',
    name: 'Digital Wave',
    uri: 'https://www.soundjay.com/phone/sounds/cell-phone-1.mp3',
  },
  {
    id: 'soft_chime',
    name: 'Soft Chime',
    uri: 'https://www.soundjay.com/misc/sounds/bell-ringing-05.mp3',
  },
  {
    id: 'morning_breeze',
    name: 'Morning Breeze',
    uri: 'https://www.soundjay.com/nature/sounds/birds-singing-short.mp3',
  },
  {
    id: 'simple_tone',
    name: 'Simple Tone',
    uri: 'https://www.soundjay.com/phone/sounds/cell-phone-2.mp3',
  },
];

// ─── Singleton sound instance ─────────────────────────────────────────────────
let currentSound: Audio.Sound | null = null;
let isAudioInitialized = false;

async function initAudio(): Promise<boolean> {
  if (isAudioInitialized) return true;
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });
    isAudioInitialized = true;
    return true;
  } catch (err) {
    console.log('[Ringtone] Audio mode init failed:', err);
    return false;
  }
}

export async function stopCurrentRingtone(): Promise<void> {
  const sound = currentSound;
  currentSound = null;
  if (!sound) return;
  try {
    const status = await sound.getStatusAsync();
    if (status.isLoaded) {
      await sound.stopAsync();
      await sound.unloadAsync();
    }
  } catch {
    // Ignore unload errors — sound may already be unloaded
  }
}

export async function playRingtone(
  uri: string,
  options?: { loop?: boolean; volume?: number }
): Promise<Audio.Sound | null> {
  // Always stop existing sound first
  await stopCurrentRingtone();

  // Initialize audio mode
  const ready = await initAudio();
  if (!ready) return null;

  try {
    const { sound } = await Audio.Sound.createAsync(
      { uri },
      {
        shouldPlay: true,
        isLooping: options?.loop ?? false,
        volume: options?.volume ?? 1.0,
        progressUpdateIntervalMillis: 500,
      },
      (status) => {
        // Monitor for errors in the playback status
        if (!status.isLoaded && status.error) {
          console.log('[Ringtone] Playback status error:', status.error);
          currentSound = null;
        }
      }
    );

    currentSound = sound;
    return sound;
  } catch (err) {
    console.log('[Ringtone] createAsync failed:', err);
    currentSound = null;
    return null;
  }
}

// ─── Global ringtone persistence ─────────────────────────────────────────────
export async function getSavedRingtone(): Promise<RingtoneOption> {
  try {
    const saved = await AsyncStorage.getItem(RINGTONE_KEY);
    const found = RINGTONES.find(r => r.id === saved);
    return found ?? RINGTONES[0];
  } catch {
    return RINGTONES[0];
  }
}

export async function saveRingtone(id: string): Promise<void> {
  try {
    await AsyncStorage.setItem(RINGTONE_KEY, id);
  } catch {
    // Non-fatal
  }
}

// ─── Per-contact ringtone ─────────────────────────────────────────────────────
const contactRingtoneKey = (contactId: string) => `contact_ringtone_${contactId}`;

export async function getContactRingtone(contactId: string): Promise<RingtoneOption | null> {
  try {
    const saved = await AsyncStorage.getItem(contactRingtoneKey(contactId));
    if (!saved) return null;
    return RINGTONES.find(r => r.id === saved) ?? null;
  } catch {
    return null;
  }
}

export async function saveContactRingtone(contactId: string, ringtoneId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(contactRingtoneKey(contactId), ringtoneId);
  } catch {
    // Non-fatal
  }
}

export async function clearContactRingtone(contactId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(contactRingtoneKey(contactId));
  } catch {
    // Non-fatal
  }
}

// ─── Priority chain: contact → global → default ───────────────────────────────
export async function getEffectiveRingtone(contactId?: string): Promise<RingtoneOption> {
  if (contactId) {
    const contactRingtone = await getContactRingtone(contactId);
    if (contactRingtone) return contactRingtone;
  }
  return getSavedRingtone();
}