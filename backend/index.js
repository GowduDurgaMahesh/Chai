require('dotenv').config();
const express = require('express');
const OpenAI = require('openai');
const cors = require('cors');

const app = express();
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

app.use(cors());
app.use(express.json());

// ─── CHAT ENDPOINT ───────────────────────────────────────────
app.post('/chat', async (req, res) => {
  const { messages, systemPrompt } = req.body;

  try {
    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages
      ],
      max_tokens: 80, // short = realistic call responses
      temperature: 0.85,
    });

    res.json({ reply: response.choices[0].message.content });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── TTS ENDPOINT ─────────────────────────────────────────────
app.post('/tts', async (req, res) => {
  const { text, voice = 'nova' } = req.body;
  // voices: alloy, echo, fable, onyx, nova, shimmer

  try {
    const audio = await openai.audio.speech.create({
      model: 'tts-1',        // tts-1-hd = better quality, slower
      voice,
      input: text,
      response_format: 'mp3',
    });

    const buffer = Buffer.from(await audio.arrayBuffer());
    res.set('Content-Type', 'audio/mpeg');
    res.send(buffer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── TRANSCRIBE ENDPOINT (for user voice input) ───────────────
app.post('/transcribe', async (req, res) => {
  // Will receive base64 audio from app
  // Decode → send to Whisper → return text
  const { audioBase64 } = req.body;

  try {
    const buffer = Buffer.from(audioBase64, 'base64');
    const { Readable } = require('stream');
    const stream = Readable.from(buffer);
    stream.name = 'audio.m4a'; // required by OpenAI SDK

    const transcription = await openai.audio.transcriptions.create({
      file: stream,
      model: 'whisper-1',
    });

    res.json({ text: transcription.text });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── COMBINED: chat + tts in one call (reduces roundtrips) ────
app.post('/respond', async (req, res) => {
  const { messages, systemPrompt, voice = 'nova' } = req.body;

  try {
    // 1. Get AI text
    const chatRes = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_tokens: 80,
      temperature: 0.85,
    });
    const reply = chatRes.choices[0].message.content;

    // 2. Convert to audio
    const audio = await openai.audio.speech.create({
      model: 'tts-1',
      voice,
      input: reply,
      response_format: 'mp3',
    });

    const audioBuffer = Buffer.from(await audio.arrayBuffer());

    // 3. Return both together
    res.json({
      reply,
      audio: audioBuffer.toString('base64'),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── SEND PUSH NOTIFICATION ──────────────────────────────────────────────────
app.post('/notify', async (req, res) => {
  const { pushToken, title, body } = req.body;

  if (!pushToken) {
    return res.status(400).json({ error: 'pushToken required' });
  }

  try {
    const response = await axios.post(
      'https://exp.host/--/api/v2/push/send',
      {
        to: pushToken,
        title,
        body,
        sound: 'default',
        priority: 'high',
        channelId: 'calls',
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'Accept-Encoding': 'gzip, deflate',
        },
      }
    );
    res.json({ success: true, data: response.data });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(process.env.PORT, () => {
  console.log(`Chai backend running on port ${process.env.PORT}`);
});