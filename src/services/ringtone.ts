import { Audio } from 'expo-av';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const RINGTONE_KEY        = 'selected_ringtone';
export const DEFAULT_RINGTONE_ID = 'default';

// How long to wait for audio to load before giving up
const LOAD_TIMEOUT_MS = 12_000;

export interface RingtoneOption {
  id:   string;
  name: string;
  uri:  string;
}

// ─── Ringtone list ────────────────────────────────────────────────────────────
// All URIs served from jsDelivr (Cloudflare + Fastly CDN).
// jsDelivr does NOT block non-browser User-Agents — confirmed Android-safe.
// Source package: https://cdn.jsdelivr.net/npm/ringtones/
export const RINGTONES: RingtoneOption[] = [
  {
    id:   'default',
    name: 'Default',
    uri:  'https://cdn.jsdelivr.net/npm/ringtones/Android/Default.mp3',
  },
  {
    id:   'samsung_default',
    name: 'Samsung Default',
    uri:  'https://cdn.jsdelivr.net/npm/ringtones/Samsung/Default.mp3',
  },
  {
    id:   'samsung_beautiful',
    name: 'Beautiful',
    uri:  'https://cdn.jsdelivr.net/npm/ringtones/Samsung/Beautiful%20Dream.mp3',
  },
  {
    id:   'samsung_gentle',
    name: 'Gentle Wake',
    uri:  'https://cdn.jsdelivr.net/npm/ringtones/Samsung/Gentle%20Stream.mp3',
  },
  {
    id:   'samsung_morning',
    name: 'Morning Flower',
    uri:  'https://cdn.jsdelivr.net/npm/ringtones/Samsung/Morning%20Flower.mp3',
  },
  {
    id:   'android_flutey',
    name: 'Flutey Phone',
    uri:  'https://cdn.jsdelivr.net/npm/ringtones/Android/Flutey%20Phone.mp3',
  },
];

// ─── Singleton audio state ────────────────────────────────────────────────────
let currentSound:     Audio.Sound | null = null;
let audioInitialized: boolean            = false;

async function ensureAudioMode(): Promise<boolean> {
  if (audioInitialized) return true;
  try {
    await Audio.setAudioModeAsync({
      playsInSilentModeIOS:    true,
      staysActiveInBackground: false,
      shouldDuckAndroid:       true,
    });
    audioInitialized = true;
    return true;
  } catch (err) {
    console.warn('[Ringtone] setAudioModeAsync failed:', err);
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
// Always resolves — never hangs indefinitely.
// Returns the Sound object on success, null on timeout/error.
export async function playRingtone(
  uri: string,
  options?: { loop?: boolean; volume?: number },
): Promise<Audio.Sound | null> {
  // Stop any currently playing sound
  await stopCurrentRingtone();

  // Ensure audio mode is set
  const ready = await ensureAudioMode();
  if (!ready) return null;

  return new Promise<Audio.Sound | null>((resolve) => {
    let settled = false;
    let loadedSound: Audio.Sound | null = null;

    // ── Hard timeout ──────────────────────────────────────────────────────────
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      console.warn('[Ringtone] Load timeout after', LOAD_TIMEOUT_MS, 'ms for:', uri);
      if (loadedSound) {
        loadedSound.unloadAsync().catch(() => {});
      }
      currentSound = null;
      resolve(null);
    }, LOAD_TIMEOUT_MS);

    // ── Load and play ─────────────────────────────────────────────────────────
    Audio.Sound.createAsync(
      { uri },
      {
        shouldPlay:                   true,
        isLooping:                    options?.loop   ?? false,
        volume:                       options?.volume ?? 1.0,
        progressUpdateIntervalMillis: 500,
      },
      // Status callback — fires asynchronously after createAsync resolves
      (status) => {
        if (!status.isLoaded && status.error) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          console.warn('[Ringtone] Status callback error:', status.error, 'uri:', uri);
          currentSound = null;
          resolve(null);
        }
      },
    )
      .then(({ sound }) => {
        if (settled) {
          // Timeout fired before we got the sound — unload immediately
          sound.unloadAsync().catch(() => {});
          return;
        }
        settled = true;
        clearTimeout(timer);
        loadedSound  = sound;
        currentSound = sound;
        resolve(sound);
      })
      .catch((err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        console.warn('[Ringtone] createAsync rejected:', err, 'uri:', uri);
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
const contactKey = (id: string) => `contact_ringtone_${id}`;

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

// ─── Priority: contact → global → default ────────────────────────────────────
export async function getEffectiveRingtone(contactId?: string): Promise<RingtoneOption> {
  if (contactId) {
    const cr = await getContactRingtone(contactId);
    if (cr) return cr;
  }
  return getSavedRingtone();
}