import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const RINGTONE_KEY         = 'selected_ringtone';
export const DEFAULT_RINGTONE_ID  = 'default';
const        LOAD_TIMEOUT_MS      = 10_000; // 10 seconds max to load any audio

// ─── Types ────────────────────────────────────────────────────────────────────
export interface RingtoneOption {
  id:           string;
  name:         string;
  uri:          string;
  // When local assets are added, uncomment the matching line:
  // localSource?: number; // require('../../assets/audio/ring_X.mp3')
}

// ─── Ringtone definitions ─────────────────────────────────────────────────────
// Using GitHub raw CDN (Fastly) — reliable on Android, no bot-blocking.
// Replace uri with a localSource: require() once you add assets/audio/ files.
export const RINGTONES: RingtoneOption[] = [
  {
    id:   'default',
    name: 'Default',
    uri:  'https://raw.githubusercontent.com/rafaelreis-hotmart/Audio-Sample-files/master/sample-3s.mp3',
  },
  {
    id:   'classic_bell',
    name: 'Classic Bell',
    uri:  'https://raw.githubusercontent.com/rafaelreis-hotmart/Audio-Sample-files/master/sample-6s.mp3',
  },
  {
    id:   'digital_wave',
    name: 'Digital Wave',
    uri:  'https://raw.githubusercontent.com/rafaelreis-hotmart/Audio-Sample-files/master/sample-9s.mp3',
  },
  {
    id:   'soft_chime',
    name: 'Soft Chime',
    uri:  'https://raw.githubusercontent.com/rafaelreis-hotmart/Audio-Sample-files/master/sample-12s.mp3',
  },
  {
    id:   'morning_breeze',
    name: 'Morning Breeze',
    uri:  'https://raw.githubusercontent.com/rafaelreis-hotmart/Audio-Sample-files/master/sample-15s.mp3',
  },
  {
    id:   'simple_tone',
    name: 'Simple Tone',
    uri:  'https://raw.githubusercontent.com/rafaelreis-hotmart/Audio-Sample-files/master/sample.mp3',
  },
];

// ─── Singleton ────────────────────────────────────────────────────────────────
let currentSound:       Audio.Sound | null = null;
let audioInitialized:   boolean            = false;

async function initAudio(): Promise<boolean> {
  if (audioInitialized) return true;
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS:     true,
      staysActiveInBackground:  false,
      shouldDuckAndroid:        true,
    });
    audioInitialized = true;
    return true;
  } catch (err) {
    console.warn('[Ringtone] Audio mode init failed:', err);
    return false;
  }
}

// ─── Stop ─────────────────────────────────────────────────────────────────────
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
    // Already unloaded — safe to ignore
  }
}

// ─── Play ─────────────────────────────────────────────────────────────────────
// Returns the Sound object on success, null on failure or timeout.
// ALWAYS resolves — never hangs indefinitely.
export async function playRingtone(
  uri: string,
  options?: { loop?: boolean; volume?: number },
): Promise<Audio.Sound | null> {
  await stopCurrentRingtone();

  const ready = await initAudio();
  if (!ready) return null;

  return new Promise<Audio.Sound | null>((resolve) => {
    let settled = false;
    let sound: Audio.Sound | null = null;

    // ── Timeout guard ──────────────────────────────────────────────────────
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      console.warn('[Ringtone] Load timeout — treating as error');
      // Unload whatever partially loaded
      if (sound) {
        sound.unloadAsync().catch(() => {});
      }
      currentSound = null;
      resolve(null);
    }, LOAD_TIMEOUT_MS);

    // ── Load ───────────────────────────────────────────────────────────────
    Audio.Sound.createAsync(
      { uri },
      {
        shouldPlay:                    true,
        isLooping:                     options?.loop   ?? false,
        volume:                        options?.volume ?? 1.0,
        progressUpdateIntervalMillis:  500,
      },
      (status) => {
        // Status callback fires asynchronously — catch errors here
        if (!status.isLoaded && status.error) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          console.warn('[Ringtone] Playback error in status callback:', status.error);
          currentSound = null;
          resolve(null);
        }
      },
    ).then(({ sound: s }) => {
      if (settled) {
        // Timeout already fired — unload the late-arriving sound
        s.unloadAsync().catch(() => {});
        return;
      }
      settled = true;
      clearTimeout(timer);
      sound = s;
      currentSound = s;
      resolve(s);
    }).catch((err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      console.warn('[Ringtone] createAsync failed:', err);
      currentSound = null;
      resolve(null);
    });
  });
}

// ─── Global ringtone persistence ─────────────────────────────────────────────
export async function getSavedRingtone(): Promise<RingtoneOption> {
  try {
    const saved = await AsyncStorage.getItem(RINGTONE_KEY);
    return RINGTONES.find(r => r.id === saved) ?? RINGTONES[0];
  } catch {
    return RINGTONES[0];
  }
}

export async function saveRingtone(id: string): Promise<void> {
  try {
    await AsyncStorage.setItem(RINGTONE_KEY, id);
  } catch { /* non-fatal */ }
}

// ─── Per-contact ringtone ─────────────────────────────────────────────────────
const contactKey = (contactId: string) => `contact_ringtone_${contactId}`;

export async function getContactRingtone(contactId: string): Promise<RingtoneOption | null> {
  try {
    const saved = await AsyncStorage.getItem(contactKey(contactId));
    return saved ? (RINGTONES.find(r => r.id === saved) ?? null) : null;
  } catch {
    return null;
  }
}

export async function saveContactRingtone(contactId: string, ringtoneId: string): Promise<void> {
  try {
    await AsyncStorage.setItem(contactKey(contactId), ringtoneId);
  } catch { /* non-fatal */ }
}

export async function clearContactRingtone(contactId: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(contactKey(contactId));
  } catch { /* non-fatal */ }
}

// ─── Priority: contact → global → default ─────────────────────────────────────
export async function getEffectiveRingtone(contactId?: string): Promise<RingtoneOption> {
  if (contactId) {
    const cr = await getContactRingtone(contactId);
    if (cr) return cr;
  }
  return getSavedRingtone();
}