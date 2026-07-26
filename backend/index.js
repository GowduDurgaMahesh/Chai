require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Readable } = require('stream');
const axios = require('axios');
const multer = require('multer');
const FormData = require('form-data');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

const app = express();

// ─── CLIENTS ──────────────────────────────────────────────────────────────────
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
const ELEVENLABS_BASE = 'https://api.elevenlabs.io/v1';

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

// ─── ELEVENLABS: CLONE VOICE ──────────────────────────────────────────────────
app.post('/voice/clone', uploadLimiter, upload.single('file'), async (req, res) => {
  try {
    const { name, description } = req.body;
    if (!req.file) return res.status(400).json({ error: 'Audio file required' });
    if (!name || typeof name !== 'string' || name.length > 60) {
      return res.status(400).json({ error: 'Valid name required (max 60 chars)' });
    }

    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', (description || '').slice(0, 200));
    formData.append('files', req.file.buffer, {
      filename: 'voice_sample.mp3',
      contentType: 'audio/mpeg',
    });

    const response = await axios.post(
      `${ELEVENLABS_BASE}/voices/add`,
      formData,
      {
        headers: {
          'xi-api-key': ELEVENLABS_API_KEY,
          ...formData.getHeaders(),
        },
        maxContentLength: 15 * 1024 * 1024,
      }
    );

    res.json({ voice_id: response.data.voice_id });
  } catch (err) {
    console.error('[/voice/clone]', err.message);
    res.status(500).json({ error: 'Voice cloning failed. Please try again.' });
  }
});

// ─── ELEVENLABS: TEXT TO SPEECH ───────────────────────────────────────────────
app.post('/voice/speak', voiceLimiter, async (req, res) => {
  try {
    const { text, voiceId, settings } = req.body;
    if (!text || typeof text !== 'string' || text.length > 1000) {
      return res.status(400).json({ error: 'Valid text required (max 1000 chars)' });
    }
    if (!voiceId || typeof voiceId !== 'string') {
      return res.status(400).json({ error: 'voiceId required' });
    }

    const audio = await generateSpeech(text, voiceId, settings);
    res.json({ audio });
  } catch (err) {
    console.error('[/voice/speak]', err.message);
    res.status(500).json({ error: 'Speech generation failed. Please try again.' });
  }
});

// ─── RESPOND (Gemini AI + ElevenLabs TTS) ────────────────────────────────────
app.post('/respond', aiLimiter, async (req, res) => {
  const { messages, systemPrompt, voice = 'nova', cacheKey, voiceId } = req.body;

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
    const resolvedVoiceId = voiceId || DEFAULT_VOICES[voice] || DEFAULT_VOICES['nova'];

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
app.post('/transcribe', aiLimiter, async (req, res) => {
  const { audioBase64, callType } = req.body;
  if (!audioBase64) return res.status(400).json({ error: 'audioBase64 required' });
  if (callType === 'listen') return res.json({ text: '' });

  try {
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

// ─── LIMIT MESSAGE ────────────────────────────────────────────────────────────
app.post('/limit-message', async (req, res) => {
  const { voice = 'nova', plan = 'free', limitType = 'time', voiceId } = req.body;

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
  const resolvedVoiceId = voiceId || DEFAULT_VOICES[voice] || DEFAULT_VOICES['nova'];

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

  setInterval(async () => {
    try {
      await axios.get('https://chai-jskq.onrender.com/ping');
      console.log('[Keep-alive] Pinged successfully');
    } catch (err) {
      console.log('[Keep-alive] Ping failed:', err.message);
    }
  }, 10 * 60 * 1000);
});