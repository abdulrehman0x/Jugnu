import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

interface LafzDatasetItem {
  id: string;
  shahmukhiVoweled: string;
  shahmukhiPlain: string;
  roman: string;
  phonetic: string;
  speechHint: string;
  exampleShahmukhi: string;
  exampleRoman: string;
}

type TtsDialect = 'majhi' | 'pothohari';
type TtsMode = 'word' | 'example';

const PORT = Number(process.env.PORT || 3000);
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const MAX_CACHE_ENTRIES = 120;

const lafzDataPath = path.resolve(process.cwd(), 'src/data/aajDaLafz.json');
const lafzMap = new Map<string, LafzDatasetItem>();

try {
  const rawJson = fs.readFileSync(lafzDataPath, 'utf8');
  const items = JSON.parse(rawJson) as LafzDatasetItem[];
  for (const item of items) {
    if (item && typeof item.id === 'string') {
      lafzMap.set(item.id, item);
    }
  }
} catch (err) {
  console.error('Failed to load aajDaLafz.json on server:', err);
}

const wavCache = new Map<string, Buffer>();

function getCachedWav(key: string): Buffer | undefined {
  const hit = wavCache.get(key);
  if (!hit) return undefined;
  // Refresh insertion order for simple LRU eviction
  wavCache.delete(key);
  wavCache.set(key, hit);
  return hit;
}

function setCachedWav(key: string, value: Buffer): void {
  if (wavCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = wavCache.keys().next().value;
    if (typeof oldestKey === 'string') {
      wavCache.delete(oldestKey);
    }
  }
  wavCache.set(key, value);
}

function getGenAIClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeShortText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  const cleaned = value.replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  if (!cleaned || cleaned.length > maxLength) return '';
  return cleaned;
}

function buildDialectStylePrompt(dialect: TtsDialect, mode: TtsMode): string {
  const paceNote =
    mode === 'word'
      ? 'Speak this single vocabulary word clearly at a warm, learner-friendly teaching pace with natural final emphasis.'
      : 'Speak this everyday sentence naturally at a clear conversational pace.';

  if (dialect === 'pothohari') {
    return `Warm native Pakistani Punjabi speaker from Rawalpindi and the Potohar region (Pothohari dialect) with an authentic Pakistani Punjabi accent. Honor retroflex stops (ڑ، ٹ، ڈ، ݨ), aspirated consonants (بھ، پھ، ٹھ، ڈھ، کھ، گھ), and Pothohari melodic cadence rather than standard Urdu or English pronunciation. ${paceNote}`;
  }

  return `Warm native Pakistani Punjabi speaker from Lahore (Majhi dialect) with an authentic Pakistani Lahori Punjabi accent. Honor retroflex stops (ڑ، ٹ، ڈ، ݨ), aspirated consonants (بھ، پھ، ٹھ، ڈھ، کھ، گھ), and natural Majhi stress and vowel length rather than standard Urdu or English pronunciation. ${paceNote}`;
}

async function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/tts/punjabi', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as Record<string, unknown>;
      const lafzId = typeof body.lafzId === 'string' ? body.lafzId.trim() : '';
      const mode: TtsMode = body.mode === 'example' ? 'example' : 'word';
      const dialect: TtsDialect = body.dialect === 'pothohari' ? 'pothohari' : 'majhi';

      let spokenText = '';
      let cacheKey = '';

      if (lafzId) {
        if (!/^[a-zA-Z0-9_-]{1,32}$/.test(lafzId)) {
          res.status(400).json({ error: 'Invalid word identifier.' });
          return;
        }
        const entry = lafzMap.get(lafzId);
        if (!entry) {
          res.status(404).json({ error: 'Word entry not found.' });
          return;
        }
        spokenText =
          mode === 'example'
            ? entry.exampleShahmukhi
            : `${entry.shahmukhiVoweled}۔`;
        cacheKey = `lafz:${entry.id}:${mode}:${dialect}`;
      } else {
        const shahmukhi = sanitizeShortText(body.shahmukhi, 220);
        if (!shahmukhi) {
          res.status(400).json({ error: 'Provide either lafzId or valid Punjabi text.' });
          return;
        }
        spokenText = shahmukhi.endsWith('۔') || shahmukhi.endsWith('!') || shahmukhi.endsWith('؟')
          ? shahmukhi
          : `${shahmukhi}۔`;
        cacheKey = `phrase:${dialect}:${mode}:${spokenText}`;
      }

      const cached = getCachedWav(cacheKey);
      if (cached) {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(cached);
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(503).json({
          error: 'Punjabi voice synthesis is not configured in this environment.',
        });
        return;
      }

      const response = await ai.models.generateContent({
        model: TTS_MODEL,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: spokenText,
                speechMetadata: {
                  style: buildDialectStylePrompt(dialect, mode),
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: dialect === 'pothohari' ? 'Puck' : 'Charon',
              },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(502).json({
          error: 'Voice model did not return audio data. Please try again.',
        });
        return;
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');
      setCachedWav(cacheKey, wavBuffer);

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const apiErr = err as { status?: number; code?: number; message?: string };
      const status = apiErr?.status ?? apiErr?.code;
      const msg = apiErr?.message ?? String(err);
      console.error('Punjabi TTS error:', status ?? 'unknown', msg);
      if (status === 429) {
        res.status(429).json({
          error: 'Voice service is busy right now. Please try again in a moment.',
        });
        return;
      }
      if (status === 401 || status === 403) {
        res.status(503).json({
          error: 'Punjabi voice synthesis is unavailable with the current environment credentials.',
        });
        return;
      }
      res.status(500).json({
        error: 'Unable to generate Punjabi accent audio right now.',
      });
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chaah & Shahmukhi server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Server startup failure:', err);
  process.exit(1);
});
