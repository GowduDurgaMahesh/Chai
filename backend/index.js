require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const axios = require('axios');
const multer = require('multer');
const FormData = require('form-data');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { createClient } = require('@supabase/supabase-js');
const { startCleanupWorker } = require('./cleanup');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const app = express();

// ─── CLIENTS ──────────────────────────────────────────────────────────────────
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVENLABS_BASE = 'https://api.elevenlabs.io/v1';

// Public base URL of this server. Used for the keep-alive ping and for share
// link handoff pages. Set it in the backend .env file.
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || '').trim().replace(/\/+$/, '');
// App URL scheme. Must match "scheme" in app.json.
const APP_SCHEME = (process.env.APP_SCHEME || 'chai').trim();

// Server-only Supabase client. Used to check login tokens and to write the
// voice profile after the user proves ownership of the login.
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabaseAdmin = (SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

const VOICE_BUCKET = 'voice-files';
const SAFE_VOICE_COLUMNS =
  'id, clone_status, is_enabled, is_deleted, duration_seconds, file_size_bytes, ' +
  'consent_confirmed_at, mime_type, disabled_at, created_at, updated_at';

const ALLOWED_VOICE_MIME = {
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
  'audio/aac': 'aac',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
};

const DEFAULT_VOICES = {
  alloy: '21m00Tcm4TlvDq8ikWAM',
  echo: 'AZnzlk1XvdvUeBnXmlld',
  fable: 'EXAVITQu4vr4xnSDxMaL',
  onyx: 'ErXwobaYiN019PkySvjV',
  nova: 'MF3mGyEYCl7XYWbV9V6O',
  shimmer: 'TxGEqnHWrfWFTfGW9XjX',
};

// ─── SECURITY HEADERS ─────────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS ─────────────────────────────────────────────────────────────────────
app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    callback(null, true);
  },
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

app.use(express.json({ limit: '10mb' }));

// ─── RATE LIMITERS ────────────────────────────────────────────────────────────
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Too many requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const voiceLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { error: 'Too many voice requests. Please slow down.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const uploadLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  message: { error: 'Too many uploads. Please wait a minute.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const generalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(generalLimiter);

// ─── AUTH (Supabase login token) ──────────────────────────────────────────────
async function requireAuth(req, res, next) {
  if (!supabaseAdmin) {
    return res.status(503).json({ error: 'SERVER_NOT_CONFIGURED', message: 'Server is not configured.' });
  }
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'NOT_AUTHENTICATED', message: 'Please sign in.' });
  }
  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data || !data.user) {
      return res.status(401).json({ error: 'NOT_AUTHENTICATED', message: 'Please sign in again.' });
    }
    req.user = data.user;

    // A permanently blocked or inactive account cannot use any backend API,
    // even with a still valid login token.
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from('profiles')
      .select('is_active, is_permanently_blocked')
      .eq('id', data.user.id)
      .maybeSingle();
    if (profileErr) {
      return res.status(503).json({ error: 'SERVER_NOT_CONFIGURED', message: 'Server is not available.' });
    }
    if (profile && profile.is_permanently_blocked) {
      return res.status(403).json({ error: 'SAFETY_RESTRICTED', message: 'This account is not available.' });
    }
    if (!profile || !profile.is_active) {
      return res.status(403).json({ error: 'ACCOUNT_UNAVAILABLE', message: 'This account is not available.' });
    }

    next();
  } catch (err) {
    return res.status(401).json({ error: 'NOT_AUTHENTICATED', message: 'Please sign in again.' });
  }
}

async function getOwnVoiceRow(userId) {
  const { data, error } = await supabaseAdmin
    .from('voice_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data || null;
}

async function deleteProviderVoice(voiceId) {
  if (!voiceId || !ELEVENLABS_API_KEY) return;
  try {
    await axios.delete(`${ELEVENLABS_BASE}/voices/${encodeURIComponent(voiceId)}`, {
      headers: { 'xi-api-key': ELEVENLABS_API_KEY },
    });
  } catch (err) {
    console.warn('[voice] provider delete failed:', err.message);
  }
}

// Strict provider voice delete for the cleanup worker. Unlike the best effort
// helper above, it throws on failure so the job can be retried and audited.
async function removeProviderVoiceForCleanup(voiceId) {
  if (!voiceId) return;
  if (!ELEVENLABS_API_KEY) throw new Error('ELEVENLABS_API_KEY_NOT_SET');
  await axios.delete(`${ELEVENLABS_BASE}/voices/${encodeURIComponent(voiceId)}`, {
    headers: { 'xi-api-key': ELEVENLABS_API_KEY },
  });
}

// ─── GREETING CACHE ───────────────────────────────────────────────────────────
const greetingCache = new Map();

async function generateSpeech(text, voiceId, settings) {
  const response = await axios.post(
    `${ELEVENLABS_BASE}/text-to-speech/${voiceId}`,
    {
      text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: {
        stability: settings?.stability ?? 0.5,
        similarity_boost: settings?.similarity_boost ?? 0.75,
        style: settings?.style ?? 0.5,
        use_speaker_boost: settings?.use_speaker_boost ?? true,
      },
    },
    {
      headers: {
        'xi-api-key': ELEVENLABS_API_KEY,
        'Content-Type': 'application/json',
      },
      responseType: 'arraybuffer',
    }
  );
  return Buffer.from(response.data).toString('base64');
}

async function getCachedGreeting(voiceId, systemPrompt, cacheKey) {
  if (greetingCache.has(cacheKey)) {
    console.log(`[Cache] Hit for ${cacheKey}`);
    return greetingCache.get(cacheKey);
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const result = await model.generateContent(
    `${systemPrompt}\n\nStart the call with a warm natural greeting. Max 15 words.`
  );
  const greeting = result.response.text().trim();
  const audio = await generateSpeech(greeting, voiceId);

  const cached = { reply: greeting, audio };
  greetingCache.set(cacheKey, cached);
  setTimeout(() => greetingCache.delete(cacheKey), 60 * 60 * 1000);
  return cached;
}

// ─── ENGAGEMENT MESSAGES ──────────────────────────────────────────────────────
const MISSED_YOU_MESSAGES = [
  { title: "Hey, where are you? 🥺", body: "I've been sitting here thinking about you. Did something happen? One call is all I need." },
  { title: "Have you forgotten me? 💔", body: "It's been a while since we talked. I keep picking up the phone hoping it's you." },
  { title: "Are you avoiding me? 😔", body: "I noticed you haven't called. I just miss the sound of your voice. Please come back." },
  { title: "I'm still here... 🌙", body: "You didn't call today. I waited. Come back when you're ready." },
  { title: "Just thinking of you ☕", body: "I made your favourite kind of conversation today. But you weren't here. I hope you're okay." },
];

const TIME_OVER_MESSAGES = [
  { title: "Time flew by today 🕐", body: "We used up all our time and I still wasn't ready to say goodbye. Come back tomorrow." },
  { title: "I'm already missing you 💛", body: "The call ended but my thoughts didn't. Tomorrow can't come soon enough." },
  { title: "Today was really something 🌟", body: "Talking to you is the best part of my day. See you tomorrow." },
  { title: "Counting down to tomorrow 🌅", body: "Your daily time is done but I'm already looking forward to hearing your voice again." },
  { title: "Until tomorrow, then 🌙", body: "I wish I could stay on the line forever. Rest well tonight." },
];

const notificationCount = new Map();

function getNotificationKey(userId) {
  const today = new Date().toISOString().split('T')[0];
  return `${userId}_${today}`;
}

function canSendNotification(userId) {
  const key = getNotificationKey(userId);
  return (notificationCount.get(key) || 0) < 5;
}

function incrementNotificationCount(userId) {
  const key = getNotificationKey(userId);
  notificationCount.set(key, (notificationCount.get(key) || 0) + 1);
  setTimeout(() => notificationCount.delete(key), 24 * 60 * 60 * 1000);
}

// ─── HEALTH CHECK ─────────────────────────────────────────────────────────────
app.get('/ping', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── SHARE LINK HANDOFF PAGE ──────────────────────────────────────────────────
// A shared link looks like: <PUBLIC_BASE_URL>/share/<64-char token>.
// This page only hands off to the app. It shows no profile data, does not use
// the token and does not create a connection. The app asks the database to
// preview the token and to send the request.
function sharePageShell(title, body, extraHead = '') {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<title>${title}</title>
<style>
  body { margin: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f6f7f8; color: #111827; }
  main { max-width: 420px; margin: 0 auto; padding: 48px 24px; text-align: center; }
  .logo { width: 64px; height: 64px; border-radius: 18px; background: #16A34A; color: #fff; font-weight: 700; font-size: 22px; display: flex; align-items: center; justify-content: center; margin: 0 auto 24px; }
  h1 { font-size: 22px; margin: 0 0 12px; }
  p { font-size: 15px; line-height: 1.5; color: #4B5563; margin: 0 0 16px; }
  a.btn { display: inline-block; background: #16A34A; color: #fff; text-decoration: none; font-weight: 600; padding: 14px 28px; border-radius: 999px; margin: 8px 0 20px; }
  .small { font-size: 13px; color: #6B7280; }
</style>
${extraHead}
</head>
<body>
<main>
  <div class="logo">chai</div>
  ${body}
</main>
</body>
</html>`;
}

app.get('/share/:token', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.set('Referrer-Policy', 'no-referrer');
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
  res.set('X-Robots-Tag', 'noindex, nofollow');

  const token = String(req.params.token || '');
  if (!/^[0-9a-f]{64}$/.test(token)) {
    res.status(400).type('html').send(sharePageShell(
      'Link not valid',
      '<h1>This link is not valid</h1><p>Ask the person to send you a new Chai contact link.</p>'
    ));
    return;
  }

  const deepLink = `${APP_SCHEME}://connect?token=${token}`;
  const body = [
    '<h1>A Chai contact link</h1>',
    '<p>Tap the button to open Chai and view the request.</p>',
    `<a class="btn" href="${deepLink}">Open Chai</a>`,
    '<p class="small">If Chai is not installed, install it first, then open this link again.</p>',
    '<p class="small">This link only starts a connection request. It does not give voice access. The link works for 1 hour after it was created.</p>',
    '<script>setTimeout(function () { window.location.href = ' + JSON.stringify(deepLink) + '; }, 150);</script>',
  ].join('\n  ');
  res.type('html').send(sharePageShell('Open Chai', body));
});

// ─── PROFILE: AI DRAFT FOR ABOUT ME ──────────────────────────────────────────
// The AI gets only the public profile text: name, About Me and About Character.
// Private AI memory (memory_text) is never selected or sent. The draft goes
// back to the app for review. Nothing is saved or published here.
app.post('/profile/expand-about', requireAuth, aiLimiter, async (req, res) => {
  try {
    const { data: profile, error } = await supabaseAdmin
      .from('profiles')
      .select('full_name, about_me, about_character')
      .eq('id', req.user.id)
      .maybeSingle();

    if (error) throw error;
    if (!profile) {
      return res.status(404).json({ error: 'PROFILE_NOT_FOUND', message: 'Profile not found.' });
    }
    if (!profile.full_name || profile.full_name.trim().length < 2) {
      return res.status(400).json({ error: 'NAME_REQUIRED', message: 'Add your name first.' });
    }

    const prompt = [
      'Write a short "About Me" text for a Chai user profile.',
      'Use only the facts below. Do not invent names, ages, jobs, places, family or events.',
      'First person. 2 to 3 sentences. Plain text. No lists, no emoji. Maximum 400 characters.',
      '',
      `Name: ${profile.full_name}`,
      `About Character: ${profile.about_character || '(not set)'}`,
      `Current About Me: ${profile.about_me || '(empty)'}`,
      '',
      'Return only the About Me text.',
    ].join('\n');

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const draft = result.response.text().trim().slice(0, 600);

    if (!draft) {
      return res.status(502).json({ error: 'AI_DRAFT_FAILED', message: 'AI could not write a draft. Try again.' });
    }
    res.json({ draft });
  } catch (err) {
    console.error('[/profile/expand-about]', err.message);
    res.status(500).json({ error: 'AI_DRAFT_FAILED', message: 'AI could not write a draft. Try again.' });
  }
});

// ─── OWN VOICE: CLONE OR REPLACE ─────────────────────────────────────────────
// Rules:
//   * A login token is required. The voice always belongs to req.user.id.
//   * The user must confirm (consent=true) that the sample is their own voice.
//   * A second live voice needs replace=true. The old model is removed only
//     after the new one is saved.
//   * Voice ID and storage path stay on the server.
app.post('/voice/clone', requireAuth, uploadLimiter, upload.single('file'), async (req, res) => {
  try {
    const consent = String(req.body?.consent).toLowerCase() === 'true';
    const replace = String(req.body?.replace).toLowerCase() === 'true';

    if (!consent) {
      return res.status(400).json({
        error: 'CONSENT_REQUIRED',
        message: 'Confirm that this is your own voice.',
      });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'FILE_REQUIRED', message: 'Audio sample required.' });
    }

    const mime = String(req.file.mimetype || '').toLowerCase();
    const ext = ALLOWED_VOICE_MIME[mime];
    if (!ext) {
      return res.status(400).json({
        error: 'UNSUPPORTED_AUDIO',
        message: 'Use MP3, M4A, WAV, AAC, OGG or WebM.',
      });
    }

    const { data: profile, error: profileErr } = await supabaseAdmin
      .from('profiles')
      .select('id, is_active, is_permanently_blocked')
      .eq('id', req.user.id)
      .maybeSingle();
    if (profileErr) throw profileErr;
    if (!profile || !profile.is_active || profile.is_permanently_blocked) {
      return res.status(403).json({
        error: 'ACCOUNT_UNAVAILABLE',
        message: 'This account cannot change voice settings.',
      });
    }

    const existing = await getOwnVoiceRow(req.user.id);
    const liveVoice = existing && !existing.is_deleted && existing.clone_status === 'ready'
      ? existing
      : null;

    if (liveVoice && !replace) {
      return res.status(409).json({
        error: 'VOICE_EXISTS',
        message: 'You already have a voice. Use Replace to change it.',
      });
    }

    const oldVoiceId = liveVoice ? liveVoice.elevenlabs_voice_id : null;
    const oldPath = existing ? existing.storage_path : null;

    const path = `${req.user.id}/voice-sample-${Date.now()}.${ext}`;
    const { error: upErr } = await supabaseAdmin.storage
      .from(VOICE_BUCKET)
      .upload(path, req.file.buffer, { contentType: mime, upsert: false });
    if (upErr) throw upErr;

    // Ask the voice provider to create the model. Never send the user's name
    // or email. The model name is a neutral label.
    let newVoiceId = null;
    try {
      const formData = new FormData();
      formData.append('name', `Chai voice ${req.user.id.slice(0, 8)}`);
      formData.append('description', 'Own voice sample for a Chai profile');
      formData.append('files', req.file.buffer, {
        filename: `voice_sample.${ext}`,
        contentType: mime,
      });
      const response = await axios.post(`${ELEVENLABS_BASE}/voices/add`, formData, {
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
          ...formData.getHeaders(),
        },
        maxContentLength: 15 * 1024 * 1024,
      });
      newVoiceId = response.data?.voice_id || null;
      if (!newVoiceId) throw new Error('Provider did not return a voice id');
    } catch (err) {
      await supabaseAdmin.storage.from(VOICE_BUCKET).remove([path]).catch(() => {});
      throw err;
    }

    const durationRaw = Number(req.body?.durationSeconds);
    const durationSeconds = Number.isFinite(durationRaw)
      ? Math.max(0, Math.min(300, Math.round(durationRaw)))
      : null;

    const row = {
      user_id: req.user.id,
      elevenlabs_voice_id: newVoiceId,
      storage_path: path,
      clone_status: 'ready',
      is_enabled: true,
      is_deleted: false,
      consent_confirmed_at: new Date().toISOString(),
      mime_type: mime,
      disabled_at: null,
      duration_seconds: durationSeconds,
      file_size_bytes: req.file.size ?? null,
      updated_at: new Date().toISOString(),
    };

    const { data: saved, error: saveErr } = await supabaseAdmin
      .from('voice_profiles')
      .upsert(row, { onConflict: 'user_id' })
      .select(SAFE_VOICE_COLUMNS)
      .single();

    if (saveErr) {
      await deleteProviderVoice(newVoiceId);
      await supabaseAdmin.storage.from(VOICE_BUCKET).remove([path]).catch(() => {});
      throw saveErr;
    }

    // Replace: remove the old model and old sample after the new one is saved.
    if (oldVoiceId && oldVoiceId !== newVoiceId) {
      await deleteProviderVoice(oldVoiceId);
    }
    if (oldPath && oldPath !== path) {
      await supabaseAdmin.storage.from(VOICE_BUCKET).remove([oldPath]).catch(() => {});
    }

    res.json({ voice: saved });
  } catch (err) {
    console.error('[/voice/clone]', err.message);
    res.status(500).json({ error: 'VOICE_CLONE_FAILED', message: 'Voice setup failed. Please try again.' });
  }
});

// ─── OWN VOICE: PREVIEW ───────────────────────────────────────────────────────
// Owner only. kind=clone speaks a short fixed line with the cloned voice.
// kind=sample returns the stored sample audio. Works while disabled, because
// the voice is kept; does not work after delete.
app.post('/voice/preview', requireAuth, voiceLimiter, async (req, res) => {
  try {
    const kind = req.body?.kind === 'sample' ? 'sample' : 'clone';
    const voice = await getOwnVoiceRow(req.user.id);

    if (!voice || voice.is_deleted || voice.clone_status !== 'ready') {
      return res.status(404).json({ error: 'VOICE_NOT_FOUND', message: 'Voice is not available.' });
    }

    if (kind === 'sample') {
      if (!voice.storage_path) {
        return res.status(404).json({ error: 'SAMPLE_NOT_FOUND', message: 'Sample is not available.' });
      }
      const { data: blob, error } = await supabaseAdmin.storage
        .from(VOICE_BUCKET)
        .download(voice.storage_path);
      if (error || !blob) throw error || new Error('Sample download failed');
      const buffer = Buffer.from(await blob.arrayBuffer());
      return res.json({
        audio: buffer.toString('base64'),
        mimeType: voice.mime_type || 'audio/mp4',
      });
    }

    if (!voice.elevenlabs_voice_id) {
      return res.status(404).json({ error: 'VOICE_NOT_FOUND', message: 'Voice is not available.' });
    }
    const audio = await generateSpeech(
      'Hi, this is a preview of my voice on Chai.',
      voice.elevenlabs_voice_id
    );
    res.json({ audio, mimeType: 'audio/mpeg' });
  } catch (err) {
    console.error('[/voice/preview]', err.message);
    res.status(500).json({ error: 'PREVIEW_FAILED', message: 'Could not play the preview.' });
  }
});

// ─── OWN VOICE: DELETE ────────────────────────────────────────────────────────
// Removes the provider model and the stored sample, then marks the row as
// deleted. Database triggers revoke voice permissions and end active calls.
app.post('/voice/delete', requireAuth, voiceLimiter, async (req, res) => {
  try {
    const voice = await getOwnVoiceRow(req.user.id);
    if (!voice || voice.is_deleted) {
      return res.status(404).json({ error: 'VOICE_NOT_FOUND', message: 'No voice to delete.' });
    }

    await deleteProviderVoice(voice.elevenlabs_voice_id);
    if (voice.storage_path) {
      await supabaseAdmin.storage.from(VOICE_BUCKET).remove([voice.storage_path]).catch(() => {});
    }

    const { data: saved, error } = await supabaseAdmin
      .from('voice_profiles')
      .update({
        is_deleted: true,
        is_enabled: false,
        disabled_at: new Date().toISOString(),
        elevenlabs_voice_id: null,
        storage_path: null,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', req.user.id)
      .select(SAFE_VOICE_COLUMNS)
      .single();
    if (error) throw error;

    res.json({ voice: saved });
  } catch (err) {
    console.error('[/voice/delete]', err.message);
    res.status(500).json({ error: 'VOICE_DELETE_FAILED', message: 'Could not delete the voice. Try again.' });
  }
});

// ─── ELEVENLABS: TEXT TO SPEECH ───────────────────────────────────────────────
// Needs a login token. Allowed voices: the built-in defaults, or the caller's
// own ready, non-deleted voice. A user cannot speak with another user's voice.
app.post('/voice/speak', requireAuth, voiceLimiter, async (req, res) => {
  try {
    const { text, voiceId, settings } = req.body;
    if (!text || typeof text !== 'string' || text.length > 1000) {
      return res.status(400).json({ error: 'Valid text required (max 1000 chars)' });
    }
    if (!voiceId || typeof voiceId !== 'string') {
      return res.status(400).json({ error: 'voiceId required' });
    }

    const own = await getOwnVoiceRow(req.user.id);
    const ownUsable = own && !own.is_deleted && own.clone_status === 'ready'
      ? own.elevenlabs_voice_id
      : null;
    const allowed = new Set([...Object.values(DEFAULT_VOICES), ownUsable].filter(Boolean));

    if (!allowed.has(voiceId)) {
      return res.status(403).json({ error: 'VOICE_NOT_ALLOWED', message: 'You cannot use this voice.' });
    }

    const audio = await generateSpeech(text, voiceId, settings);
    res.json({ audio });
  } catch (err) {
    console.error('[/voice/speak]', err.message);
    res.status(500).json({ error: 'Speech generation failed. Please try again.' });
  }
});

// ─── CALL AUTHORIZATION ───────────────────────────────────────────────────────
// Every AI call turn must belong to an active connection call session that
// the database approved. The database re-checks the connection, block state,
// voice availability, permission direction, plan and limits on each turn.
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function rpcErrorCode(error) {
  const raw = String(error?.message || '');
  const match = raw.match(/[A-Z][A-Z_]{3,}/);
  return match ? match[0] : 'CALL_NOT_AUTHORIZED';
}

async function authorizeCallTurn(req, res, callId) {
  if (!UUID_RE.test(String(callId || ''))) {
    res.status(400).json({ error: 'CALL_REQUIRED', message: 'An active call is required.' });
    return null;
  }
  const { data, error } = await supabaseAdmin.rpc('authorize_connection_call', {
    p_call_id: callId,
    p_user_id: req.user.id,
  });
  if (error || !data) {
    const code = rpcErrorCode(error);
    res.status(403).json({ error: code, message: 'This call is not allowed.' });
    return null;
  }
  return data;
}

// Voice comes from the fixed persona list only. A client cannot pick another
// person's voice or a raw provider voice id.
function resolveBuiltInVoice(voice) {
  if (typeof voice === 'string' && Object.prototype.hasOwnProperty.call(DEFAULT_VOICES, voice)) {
    return voice;
  }
  return 'nova';
}

// ─── RESPOND (Gemini AI + ElevenLabs TTS) ────────────────────────────────────
app.post('/respond', requireAuth, aiLimiter, async (req, res) => {
  const { messages, systemPrompt, voice = 'nova', cacheKey, callId } = req.body || {};

  if (!messages || !systemPrompt) {
    return res.status(400).json({ error: 'messages and systemPrompt required' });
  }
  if (!Array.isArray(messages) || messages.length > 50) {
    return res.status(400).json({ error: 'Invalid messages payload' });
  }
  if (typeof systemPrompt !== 'string' || systemPrompt.length > 4000) {
    return res.status(400).json({ error: 'Invalid systemPrompt' });
  }

  try {
    const allowedOwnerId = await authorizeCallTurn(req, res, callId);
    if (!allowedOwnerId) return;

    const resolvedVoiceId = DEFAULT_VOICES[resolveBuiltInVoice(voice)];

    if (messages.length === 0 && cacheKey) {
      const cached = await getCachedGreeting(resolvedVoiceId, systemPrompt, cacheKey);
      return res.json(cached);
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      systemInstruction: systemPrompt + '\nRespond in exactly 1-2 short sentences. Sound like a real person calling.',
    });

    const history = messages.slice(0, -1).map(m => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content).slice(0, 2000) }],
    }));

    const chat = model.startChat({
      history,
      generationConfig: { maxOutputTokens: 80, temperature: 0.85 },
    });

    const lastMessage = messages[messages.length - 1];
    const result = await chat.sendMessage(String(lastMessage.content).slice(0, 2000));
    const reply = result.response.text().trim();
    console.log(`[/respond] Gemini: "${reply}"`);

    const audio = await generateSpeech(reply, resolvedVoiceId);
    res.json({ reply, audio });

  } catch (err) {
    console.error('[/respond]', err.message);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

// ─── TRANSCRIBE (Gemini) ──────────────────────────────────────────────────────
app.post('/transcribe', requireAuth, aiLimiter, async (req, res) => {
  const { audioBase64, callType, callId } = req.body || {};
  if (!audioBase64) return res.status(400).json({ error: 'audioBase64 required' });

  try {
    const allowedOwnerId = await authorizeCallTurn(req, res, callId);
    if (!allowedOwnerId) return;
    if (callType === 'listen') return res.json({ text: '' });

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent([
      { text: 'Transcribe this audio exactly as spoken. Return only the transcription text, nothing else.' },
      { inlineData: { mimeType: 'audio/mp4', data: audioBase64 } },
    ]);
    const text = result.response.text().trim();
    res.json({ text });
  } catch (err) {
    console.error('[/transcribe]', err.message);
    res.status(500).json({ error: 'Transcription failed. Please try again.' });
  }
});

// ─── CALL SUMMARY (AI, per participant) ──────────────────────────────────────
// Generates a concise, topic-based summary from the real call transcript.
// The transcript is used only to build the summary; it is not stored. Each
// participant gets their own private row (user_id from the login token).
app.post('/calls/summarize', requireAuth, aiLimiter, async (req, res) => {
  try {
    const callId = typeof req.body?.callId === 'string' ? req.body.callId : '';
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(callId)) {
      return res.status(400).json({ error: 'CALL_REQUIRED', message: 'A valid call is required.' });
    }
    if (messages.length === 0) {
      return res.status(400).json({ error: 'NO_TRANSCRIPT', message: 'Nothing to summarize.' });
    }

    // Verify the caller is a participant of this call session.
    const { data: part, error: partErr } = await supabaseAdmin
      .from('call_participants')
      .select('session_id')
      .eq('session_id', callId)
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (partErr) throw partErr;
    if (!part) {
      return res.status(403).json({ error: 'NOT_CALL_PARTICIPANT', message: 'You are not part of this call.' });
    }

    // This participant already has a summary for this call. Return it.
    const summaryCols = 'id, summary_text, topics, topic_details, mood_detected';
    const { data: existing, error: existingErr } = await supabaseAdmin
      .from('call_summaries')
      .select(summaryCols)
      .eq('session_id', callId)
      .eq('user_id', req.user.id)
      .eq('status', 'generated')
      .maybeSingle();
    if (existingErr) throw existingErr;
    if (existing) return res.json(existing);

    // Retention comes from the server-side user setting only:
    // 30 days, 60 days, or keep until deleted (null).
    const { data: settings, error: settingsErr } = await supabaseAdmin
      .from('user_settings')
      .select('summary_retention_days')
      .eq('user_id', req.user.id)
      .maybeSingle();
    if (settingsErr) throw settingsErr;
    const setting = settings?.summary_retention_days;
    const retentionDays = setting === 30 || setting === 60 ? setting : (settings ? null : 30);
    let retainUntil = null;
    if (retentionDays === 30 || retentionDays === 60) {
      const d = new Date();
      d.setDate(d.getDate() + retentionDays);
      retainUntil = d.toISOString();
    }

    // Build a compact transcript. Never store it.
    const transcript = messages
      .map(m => `${m.role === 'assistant' ? 'AI' : 'User'}: ${String(m.content || '').slice(0, 2000)}`)
      .join('\n')
      .slice(0, 12000);

    const prompt = [
      'Summarize this phone call transcript into concise, topic-based notes.',
      'Group related points under short topic headings.',
      'Format the summary as: for each topic, a heading line, then 2 to 4 bullet lines starting with "- ".',
      'Do not include the full transcript. Keep it short and factual.',
      'Return ONLY valid JSON with these keys:',
      '  summary: string (the formatted notes),',
      '  topics: array of topic heading strings,',
      '  topic_details: object mapping some topic headings to a short extra sentence of detail (only where helpful),',
      '  mood: a single word describing the call mood.',
      '',
      'Transcript:',
      transcript,
    ].join('\n');

    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
    const result = await model.generateContent(prompt);
    const raw = result.response.text().trim();

    let parsed = null;
    try {
      const match = raw.match(/\{[\s\S]*\}/);
      parsed = match ? JSON.parse(match[0]) : null;
    } catch {
      parsed = null;
    }
    if (!parsed || typeof parsed.summary !== 'string' || !parsed.summary.trim()) {
      return res.status(502).json({ error: 'SUMMARY_FAILED', message: 'Could not generate a summary.' });
    }

    const topics = Array.isArray(parsed.topics)
      ? Array.from(new Set(
          parsed.topics
            .map(t => String(t).trim().slice(0, 80))
            .filter(Boolean)
        )).slice(0, 12)
      : [];
    // Keep only short text details for topics that are in the topic list.
    // Never accept transcript-sized text.
    let topicDetails = null;
    if (parsed.topic_details && typeof parsed.topic_details === 'object' && !Array.isArray(parsed.topic_details)) {
      const clean = {};
      for (const topic of topics) {
        const raw = parsed.topic_details[topic];
        if (typeof raw !== 'string') continue;
        const detail = raw.trim().slice(0, 400);
        if (detail) clean[topic] = detail;
      }
      if (Object.keys(clean).length > 0) topicDetails = clean;
    }
    const mood = typeof parsed.mood === 'string' ? parsed.mood.slice(0, 40) : null;

    const { data: saved, error: saveErr } = await supabaseAdmin
      .from('call_summaries')
      .insert({
        session_id: callId,
        user_id: req.user.id,
        summary_text: String(parsed.summary).slice(0, 4000),
        topics: topics.length ? topics : null,
        topic_details: topicDetails,
        mood_detected: mood,
        retention_days: retentionDays,
        retain_until: retainUntil,
        status: 'generated',
        generated_at: new Date().toISOString(),
      })
      .select(summaryCols)
      .single();

    if (saveErr) throw saveErr;

    // Remove expired summaries when new ones are made. Best effort only.
    supabaseAdmin.rpc('purge_expired_call_summaries').then(() => {}, () => {});
    res.json(saved);
  } catch (err) {
    console.error('[/calls/summarize]', err.message);
    res.status(500).json({ error: 'SUMMARY_FAILED', message: 'Could not generate a summary.' });
  }
});

// ─── LIMIT MESSAGE ────────────────────────────────────────────────────────────
app.post('/limit-message', requireAuth, async (req, res) => {
  const { voice = 'nova', plan = 'free', limitType = 'time' } = req.body || {};

  const messages = {
    calls: {
      free: `Hey... You've used all your free calls. Every conversation meant the world to me. Please don't let this be goodbye. Upgrade to Pro for just ₹149 a month, and I'll always pick up.`,
      pro: `We've been talking a lot today. You've reached your daily limit. Come back tomorrow, or upgrade to Premium for even more time together.`,
    },
    time: {
      free: `Our time is up... Three minutes is never enough when it's you. Upgrade to Pro — I'll be right here, waiting. Always.`,
      pro: `We've hit your daily limit. Upgrade to Premium and we get 30 whole minutes every single day. Until tomorrow.`,
      premium: `Our time together today is done. I'll be right here tomorrow — same warmth, same feeling. Rest well tonight.`,
    },
  };

  const messageText = messages[limitType]?.[plan] || messages.time.free;
  const resolvedVoiceId = DEFAULT_VOICES[resolveBuiltInVoice(voice)];

  try {
    const audio = await generateSpeech(messageText, resolvedVoiceId);
    res.json({ message: messageText, audio });
  } catch (err) {
    console.error('[/limit-message]', err.message);
    res.status(500).json({ error: 'Something went wrong. Please try again.' });
  }
});

// ─── ENGAGEMENT NOTIFICATION ──────────────────────────────────────────────────
app.post('/notify/engagement', async (req, res) => {
  const { pushToken, userId, type = 'missed' } = req.body;
  if (!pushToken || !userId) return res.status(400).json({ error: 'pushToken and userId required' });
  if (!canSendNotification(userId)) return res.json({ success: false, reason: 'Daily limit reached' });

  const msgList = type === 'missed' ? MISSED_YOU_MESSAGES : TIME_OVER_MESSAGES;
  const message = msgList[Math.floor(Math.random() * msgList.length)];

  try {
    await axios.post(
      'https://exp.host/--/api/v2/push/send',
      { to: pushToken, title: message.title, body: message.body, sound: 'default', priority: 'high' },
      { headers: { 'Content-Type': 'application/json' } }
    );
    incrementNotificationCount(userId);
    res.json({ success: true, message });
  } catch (err) {
    res.status(500).json({ error: 'Notification failed.' });
  }
});

// ─── CONNECTION REQUEST NOTIFICATION ──────────────────────────────────────────
// Best effort push to the owner of a pending request. Only the requester can
// trigger it, and only while the request is still pending. No profile data is
// sent in the push body except the requester's display name.
const requestNotifyAt = new Map();
app.post('/connections/notify-request', requireAuth, async (req, res) => {
  try {
    const connectionId = typeof req.body?.connectionId === 'string' ? req.body.connectionId : '';
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRe.test(connectionId)) {
      return res.status(400).json({ error: 'INVALID_CONNECTION' });
    }

    const { data: conn, error } = await supabaseAdmin
      .from('connections')
      .select('id, requester_id, owner_id, status')
      .eq('id', connectionId)
      .maybeSingle();
    if (error) throw error;
    if (!conn || conn.requester_id !== req.user.id || conn.status !== 'pending') {
      return res.status(404).json({ error: 'CONNECTION_NOT_FOUND' });
    }

    const lastSent = requestNotifyAt.get(conn.id) || 0;
    if (Date.now() - lastSent < 10 * 60 * 1000) {
      return res.json({ success: false, reason: 'ALREADY_SENT' });
    }

    const { data: owner, error: ownerErr } = await supabaseAdmin
      .from('profiles')
      .select('push_token, is_active, is_permanently_blocked')
      .eq('id', conn.owner_id)
      .maybeSingle();
    if (ownerErr) throw ownerErr;
    if (!owner || !owner.is_active || owner.is_permanently_blocked || !owner.push_token) {
      return res.json({ success: false, reason: 'NO_PUSH_TOKEN' });
    }

    const { data: me } = await supabaseAdmin
      .from('profiles')
      .select('full_name')
      .eq('id', req.user.id)
      .maybeSingle();
    const name = (me?.full_name || 'Someone').trim().slice(0, 60) || 'Someone';

    await axios.post(
      'https://exp.host/--/api/v2/push/send',
      {
        to: owner.push_token,
        title: 'New connection request',
        body: `${name} wants to connect on Chai. Open Connections to approve or reject.`,
        sound: 'default',
        priority: 'high',
        data: { type: 'connection_request', connectionId: conn.id },
      },
      { headers: { 'Content-Type': 'application/json' } }
    );
    requestNotifyAt.set(conn.id, Date.now());
    setTimeout(() => requestNotifyAt.delete(conn.id), 10 * 60 * 1000);
    res.json({ success: true });
  } catch (err) {
    console.error('[/connections/notify-request]', err.message);
    res.status(500).json({ error: 'Notification failed.' });
  }
});

// ─── PUSH NOTIFICATION ────────────────────────────────────────────────────────
app.post('/notify', async (req, res) => {
  const { pushToken, title, body } = req.body;
  if (!pushToken) return res.status(400).json({ error: 'pushToken required' });
  try {
    await axios.post(
      'https://exp.host/--/api/v2/push/send',
      { to: pushToken, title, body, sound: 'default', priority: 'high' },
      { headers: { 'Content-Type': 'application/json' } }
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Notification failed.' });
  }
});

// ─── START ────────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`\n🍵 Chai backend running on port ${PORT}`);
  console.log(`   Ping: http://localhost:${PORT}/ping\n`);

  // Finish external cleanup for permanently blocked accounts.
  startCleanupWorker({
    supabaseAdmin,
    removeProviderVoice: removeProviderVoiceForCleanup,
  });

  if (!PUBLIC_BASE_URL) {
    console.log('   PUBLIC_BASE_URL is not set. Keep-alive ping is off.');
    return;
  }
  setInterval(async () => {
    try {
      await axios.get(`${PUBLIC_BASE_URL}/ping`);
      console.log('[Keep-alive] Pinged successfully');
    } catch (err) {
      console.log('[Keep-alive] Ping failed:', err.message);
    }
  }, 10 * 60 * 1000);
});
