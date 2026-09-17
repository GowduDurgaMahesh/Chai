import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const RINGTONE_KEY = 'selected_ringtone';
export const DEFAULT_RINGTONE_ID = 'default';

// ─── Ringtone definitions ─────────────────────────────────────────────────────
// Using royalty-free public domain audio URLs
export interface RingtoneOption {
  id: string;
  name: string;
  uri: string;
}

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

// ─── Singleton sound instance ──────────────────────────────────────────────────
let currentSound: Audio.Sound | null = null;

export async function stopCurrentRingtone(): Promise<void> {
  if (currentSound) {
    try {
      await currentSound.stopAsync();
      await currentSound.unloadAsync();
    } catch {
      // ignore unload errors
    }
    currentSound = null;
  }
}

export async function playRingtone(
  uri: string,
  options?: { loop?: boolean; volume?: number }
): Promise<Audio.Sound | null> {
  try {
    await stopCurrentRingtone();

    await Audio.setAudioModeAsync({
      playsInSilentModeIOS: true,
      staysActiveInBackground: false,
      shouldDuckAndroid: true,
    });

    const { sound } = await Audio.Sound.createAsync(
      { uri },
      {
        shouldPlay: true,
        isLooping: options?.loop ?? false,
        volume: options?.volume ?? 1.0,
      }
    );

    currentSound = sound;
    return sound;
  } catch (err) {
    console.log('[Ringtone] Playback error:', err);
    return null;
  }
}

export async function getSavedRingtone(): Promise<RingtoneOption> {
  try {
    const saved = await AsyncStorage.getItem(RINGTONE_KEY);
    const found = RINGTONES.find(r => r.id === saved);
    return found || RINGTONES[0];
  } catch {
    return RINGTONES[0];
  }
}

// ─── Per-contact ringtone ─────────────────────────────────────────────────────
const contactRingtoneKey = (contactId: string) => `contact_ringtone_${contactId}`;

export async function getContactRingtone(contactId: string): Promise<RingtoneOption | null> {
  try {
    const saved = await AsyncStorage.getItem(contactRingtoneKey(contactId));
    if (!saved) return null;
    return RINGTONES.find(r => r.id === saved) || null;
  } catch {
    return null;
  }
}

export async function saveContactRingtone(contactId: string, ringtoneId: string): Promise<void> {
  await AsyncStorage.setItem(contactRingtoneKey(contactId), ringtoneId);
}

export async function clearContactRingtone(contactId: string): Promise<void> {
  await AsyncStorage.removeItem(contactRingtoneKey(contactId));
}

export async function getEffectiveRingtone(contactId?: string): Promise<RingtoneOption> {
  // Priority: contact-specific → global → default
  if (contactId) {
    const contactRingtone = await getContactRingtone(contactId);
    if (contactRingtone) return contactRingtone;
  }
  return getSavedRingtone();
}

export async function saveRingtone(id: string): Promise<void> {
  await AsyncStorage.setItem(RINGTONE_KEY, id);
}