import type { Strings } from '../localization/LocalizationContext';

export type PersonaKey = 'friend' | 'partner' | 'mom' | 'dad' | 'coworker' | 'listener';
export type MoodKey = 'calm' | 'excited' | 'worried' | 'playful' | 'supportive';
export type CallTypeKey = 'listen' | 'talk';
export type VoiceKey = 'alloy' | 'echo' | 'fable' | 'onyx' | 'nova' | 'shimmer';

export interface Persona {
  key: PersonaKey;
  name: string;
  label: string;
  voice: VoiceKey;
  emoji: string;
  description: string;
  relationship: string;
}

export interface Situation {
  id: string;
  label: string;
  emoji: string;
}

export const PERSONAS: Record<PersonaKey, Persona> = {
  friend: {
    key: 'friend',
    name: 'Alex',
    label: 'Best Friend',
    voice: 'echo',
    emoji: '👋',
    description: 'Your casual, funny best friend',
    relationship: 'best friend',
  },
  partner: {
    key: 'partner',
    name: 'Jamie',
    label: 'Partner',
    voice: 'nova',
    emoji: '💙',
    description: 'Your caring, loving partner',
    relationship: 'romantic partner',
  },
  mom: {
    key: 'mom',
    name: 'Mom',
    label: 'Mom',
    voice: 'shimmer',
    emoji: '🤗',
    description: 'Your warm, nurturing mother',
    relationship: 'mother',
  },
  dad: {
    key: 'dad',
    name: 'Dad',
    label: 'Dad',
    voice: 'onyx',
    emoji: '💪',
    description: 'Your steady, supportive father',
    relationship: 'father',
  },
  coworker: {
    key: 'coworker',
    name: 'Sam',
    label: 'Coworker',
    voice: 'alloy',
    emoji: '💼',
    description: 'A friendly coworker',
    relationship: 'coworker and friend',
  },
  listener: {
    key: 'listener',
    name: 'Riley',
    label: 'Listener',
    voice: 'fable',
    emoji: '🌿',
    description: 'A calm, empathetic listener',
    relationship: 'trusted confidant',
  },
};

export const MOODS = {
  calm: {
    key: 'calm',
    label: 'Calm',
    emoji: '😌',
    prompt: 'Speak in a calm, warm, unhurried tone.',
  },
  excited: {
    key: 'excited',
    label: 'Excited',
    emoji: '😄',
    prompt: 'You are upbeat, energetic, and genuinely happy.',
  },
  worried: {
    key: 'worried',
    label: 'Caring',
    emoji: '🥺',
    prompt: 'You sound gently concerned and caring.',
  },
  playful: {
    key: 'playful',
    label: 'Playful',
    emoji: '😏',
    prompt: 'You are light, funny, teasing in a warm way.',
  },
  supportive: {
    key: 'supportive',
    label: 'Supportive',
    emoji: '🫂',
    prompt: 'You are deeply empathetic and present.',
  },
};

export const SITUATIONS: Situation[] = [
  { id: 'just_calling', label: 'Just wanted to talk to you', emoji: '📞' },
  { id: 'checking_in', label: 'Checking in after a long day', emoji: '🌙' },
  { id: 'good_news', label: 'Called to share some good news', emoji: '🎉' },
  { id: 'catching_up', label: 'Felt like catching up', emoji: '☕' },
  { id: 'late_night', label: 'Late night conversation', emoji: '🌃' },
  { id: 'need_talk', label: 'Needed someone to talk to', emoji: '💬' },
  { id: 'missing_you', label: 'Was thinking about you', emoji: '💭' },
  { id: 'random', label: 'No reason, just calling', emoji: '✨' },
];

export const CALL_TYPES = {
  listen: {
    label: 'Just Listen',
    emoji: '🎧',
    description: 'AI talks to you — relax and listen',
  },
  talk: {
    label: 'Two-Way',
    emoji: '🎤',
    description: 'You speak, AI responds naturally',
  },
};

export function getPersonaLabel(key: PersonaKey, t: Strings): string {
  switch (key) {
    case 'partner': return t.personaPartner;
    case 'mom': return t.personaMom;
    case 'dad': return t.personaDad;
    case 'coworker': return t.personaCoworker;
    case 'listener': return t.personaListener;
    default: return t.personaBestFriend;
  }
}

export function getMoodLabel(key: MoodKey, t: Strings): string {
  switch (key) {
    case 'excited': return t.excited;
    case 'worried': return t.moodCaring;
    case 'playful': return t.playful;
    case 'supportive': return t.moodSupportive;
    default: return t.calm;
  }
}

export function getSituationLabel(id: string, t: Strings): string {
  switch (id) {
    case 'checking_in': return t.situationCheckingIn;
    case 'good_news': return t.situationGoodNews;
    case 'catching_up': return t.situationCatchingUp;
    case 'late_night': return t.situationLateNight;
    case 'need_talk': return t.situationNeedTalk;
    case 'missing_you': return t.situationMissingYou;
    case 'random': return t.situationRandom;
    default: return t.situationJustCalling;
  }
}

export function getCallTypeLabel(key: CallTypeKey, t: Strings): string {
  return key === 'talk' ? t.talkModeLabel : t.listenModeLabel;
}

export function getCallTypeDescription(key: CallTypeKey, t: Strings): string {
  return key === 'talk' ? t.talkModeDesc : t.listenModeDesc;
}

export function buildSystemPrompt(
  personaKey: PersonaKey,
  situation: Situation,
  moodKey: keyof typeof MOODS,
  callType: CallTypeKey,
  learnedContext: string = '',
  contactName: string = ''
): string {
  const persona = PERSONAS[personaKey];
  const mood = MOODS[moodKey];
  const callerName = contactName || persona.name;

  return `You are ${callerName}, a ${persona.relationship} of the person you are calling.
You called them because: "${situation.label}".
${mood.prompt}
${callType === 'talk'
    ? 'This is a two-way call. Listen carefully and respond naturally. Max 2 sentences.'
    : 'You lead the conversation. Share thoughts, ask soft questions. Max 2 sentences.'}
Never reveal you are an AI. Speak like a real person. Keep every response under 30 words.
Use natural speech occasionally: "uh", "hmm", "yeah", "oh".
${learnedContext}`.trim();
}

export function formatCallDuration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function formatCallTime(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const hours = diff / (1000 * 60 * 60);
  if (hours < 1) return 'Just now';
  if (hours < 24) return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return date.toLocaleDateString([], { weekday: 'long' });
}

export interface RecentCall {
  id: string;
  personaKey: PersonaKey;
  timestamp: Date;
  duration: number;
  callType: CallTypeKey;
  missed: boolean;
}