import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../constants/theme';

export type IconName = keyof typeof Ionicons.glyphMap;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  style?: object;
}

export default function Icon({ name, size = 22, color, style }: IconProps) {
  const T = useTheme();
  return (
    <Ionicons
      name={name}
      size={size}
      color={color ?? T.textPrimary}
      style={style}
    />
  );
}

// ─── Semantic icon map — one place to change icons app-wide ──────────────────
export const ICONS = {
  // Navigation
  home:         'home' as IconName,
  homeOutline:  'home-outline' as IconName,
  contacts:     'people' as IconName,
  contactsOut:  'people-outline' as IconName,
  settings:     'settings-outline' as IconName,
  back:         'arrow-back' as IconName,
  close:        'close' as IconName,
  forward:      'chevron-forward' as IconName,
  menu:         'menu' as IconName,

  // Actions
  add:          'add' as IconName,
  edit:         'pencil' as IconName,
  delete:       'trash-outline' as IconName,
  save:         'checkmark' as IconName,
  search:       'search' as IconName,
  refresh:      'refresh' as IconName,
  cancel:       'close-circle' as IconName,
  more:         'ellipsis-horizontal' as IconName,
  history:      'time-outline' as IconName,
  flag:         'flag-outline' as IconName,
  revoke:       'person-remove-outline' as IconName,

  // Call
  call:         'call' as IconName,
  callEnd:      'call' as IconName,
  callIncoming: 'call-outline' as IconName,
  callOutgoing: 'arrow-up-circle-outline' as IconName,
  callMissed:   'arrow-down-circle-outline' as IconName,

  // In-call controls
  mic:          'mic' as IconName,
  micOff:       'mic-off' as IconName,
  speaker:      'volume-high' as IconName,
  speakerOff:   'volume-mute' as IconName,
  hold:         'pause' as IconName,
  keypad:       'keypad' as IconName,

  // Profile / Settings rows
  person:       'person-outline' as IconName,
  subscription: 'card-outline' as IconName,
  ringtone:     'musical-notes-outline' as IconName,
  appearance:   'contrast-outline' as IconName,
  language:     'globe-outline' as IconName,
  callLang:     'chatbubble-outline' as IconName,
  terms:        'document-text-outline' as IconName,
  privacy:      'shield-checkmark-outline' as IconName,
  signOut:      'log-out-outline' as IconName,

  // Media
  play:         'play' as IconName,
  pause:        'pause' as IconName,
  upload:       'cloud-upload-outline' as IconName,
  mic2:         'mic-outline' as IconName,
  camera:       'camera' as IconName,

  // Status
  star:         'star' as IconName,
  starOutline:  'star-outline' as IconName,
  favorite:     'heart' as IconName,
  check:        'checkmark-circle' as IconName,
  warning:      'warning-outline' as IconName,
  error:        'close-circle-outline' as IconName,
  info:         'information-circle-outline' as IconName,
  offline:      'wifi' as IconName,
  eye:          'eye-outline' as IconName,
  eyeOff:       'eye-off-outline' as IconName,
  lock:         'lock-closed-outline' as IconName,
  voice:        'radio-outline' as IconName,
  time:         'time-outline' as IconName,
  phone:        'phone-portrait-outline' as IconName,

  // Additional semantic aliases
  checkmark:    'checkmark' as IconName,
  profile:      'person-outline' as IconName,
  document:     'document-text-outline' as IconName,
  shield:       'shield-checkmark-outline' as IconName,
  backspace: 'backspace-outline' as IconName,

  // Sharing
  share:        'share-social-outline' as IconName,
  link:         'link-outline' as IconName,
  copy:         'copy-outline' as IconName,
} as const;