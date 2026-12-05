import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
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
const MAX_RATE_BUCKETS = 2000;
const API_WINDOW_MS = 60_000;
const API_MAX_REQUESTS = 120;
const TTS_UNCACHED_WINDOW_MS = 10 * 60_000;
const TTS_UNCACHED_MAX_REQUESTS = 25;

const candidatePaths = [
  path.resolve(process.cwd(), 'src/data/aajDaLafz.json'),
  path.resolve(import.meta.dirname ?? process.cwd(), 'src/data/aajDaLafz.json'),
];
const lafzDataPath = candidatePaths.find((p) => fs.existsSync(p)) ?? candidatePaths[0];
const lafzMap = new Map<string, LafzDatasetItem>();

try {
  const rawJson = fs.readFileSync(lafzDataPath, 'utf8');
  const items = JSON.parse(rawJson) as LafzDatasetItem[];
  for (const item of items) {
    if (item && typeof item.id === 'string') {
      lafzMap.set(item.id, item);
    }
  }
} catch {
  console.error('Failed to load word dataset on server.');
}

const wavCache = new Map<string, Buffer>();
const inFlightTts = new Map<string, Promise<Buffer | null>>();

const configuredGeminiKey = process.env.GEMINI_API_KEY?.trim();
const ttsAi: GoogleGenAI | null =
  configuredGeminiKey && configuredGeminiKey !== 'MY_GEMINI_API_KEY'
    ? new GoogleGenAI({
        apiKey: configuredGeminiKey,
        apiVersion: 'v1beta',
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      })
    : null;

interface RateBucket {
  count: number;
  resetAt: number;
}

const apiRateBuckets = new Map<string, RateBucket>();
const ttsUncachedBuckets = new Map<string, RateBucket>();

function consumeRateLimit(
  store: Map<string, RateBucket>,
  key: string,
  limit: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const existing = store.get(key);

  if (!existing || existing.resetAt <= now) {
    if (store.size >= MAX_RATE_BUCKETS) {
      const oldestKey = store.keys().next().value;
      if (typeof oldestKey === 'string') {
        store.delete(oldestKey);
      }
    }
    store.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function getClientIp(req: Request): string {
  const raw = req.ip || req.socket.remoteAddress || 'unknown';
  return raw.slice(0, 64);
}

function normalizeHost(rawHost: string | undefined): string {
  if (!rawHost) return '';
  return rawHost.trim().toLowerCase().replace(/:(80|443)$/, '');
}

const configuredAppHost = (() => {
  const raw = process.env.APP_URL?.trim();
  if (!raw || raw === 'MY_APP_URL') return '';
  try {
    return normalizeHost(new URL(raw).host);
  } catch {
    return '';
  }
})();

function isSameOriginPost(req: Request): boolean {
  const secFetchSite = req.get('sec-fetch-site');
  if (secFetchSite === 'cross-site') {
    return false;
  }
  if (secFetchSite === 'same-origin' || secFetchSite === 'none') {
    return true;
  }

  const originHeader = req.get('origin');
  if (!originHeader) {
    return true;
  }

  try {
    const originHost = normalizeHost(new URL(originHeader).host);
    if (!originHost) return false;
    const forwardedHost = normalizeHost(req.get('x-forwarded-host')?.split(',')[0]);
    const requestHost = normalizeHost(req.get('host'));
    return (
      originHost === forwardedHost ||
      originHost === requestHost ||
      (configuredAppHost.length > 0 && originHost === configuredAppHost)
    );
  } catch {
    return false;
  }
}

function getCachedWav(key: string): Buffer | undefined {
  const hit = wavCache.get(key);
  if (!hit) return undefined;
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

function getTtsClient(): GoogleGenAI | null {
  if (ttsAi) return ttsAi;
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

async function generateTtsWavWithRetry(
  client: GoogleGenAI,
  spokenText: string,
  dialect: TtsDialect,
  mode: TtsMode
): Promise<Buffer | null> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await client.models.generateContent({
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
      if (base64Audio) {
        return Buffer.from(base64Audio, 'base64');
      }
    } catch (err) {
      const apiErr = err as { status?: number; code?: number };
      const status = apiErr?.status ?? apiErr?.code;
      if (attempt === 0 && (status === undefined || status >= 500 || status === 429)) {
        await new Promise((r) => setTimeout(r, 450));
        continue;
      }
      throw err;
    }

    if (attempt === 0) {
      await new Promise((r) => setTimeout(r, 450));
    }
  }
  return null;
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

function buildCspHeader(isProduction: boolean): string {
  const scriptSrc = isProduction
    ? "'self' https://apis.google.com https://www.gstatic.com https://accounts.google.com https://*.firebaseapp.com"
    : "'self' 'unsafe-inline' https://apis.google.com https://www.gstatic.com https://accounts.google.com https://*.firebaseapp.com";
  const connectSrc = isProduction
    ? "'self' https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://*.firebaseapp.com https://accounts.google.com https://www.googleapis.com"
    : "'self' ws: wss: https://*.googleapis.com https://*.firebaseio.com wss://*.firebaseio.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firestore.googleapis.com https://*.firebaseapp.com https://accounts.google.com https://www.googleapis.com";

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "form-action 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://*.googleusercontent.com https://www.gstatic.com",
    "media-src 'self' blob: data:",
    `connect-src ${connectSrc}`,
    "frame-src 'self' https://*.firebaseapp.com https://*.web.app https://accounts.google.com",
  ].join('; ');
}

async function createApp() {
  const app = express();
  const isProduction = process.env.NODE_ENV === 'production';
  const cspHeader = buildCspHeader(isProduction);

  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  // Security headers across all responses (preserving iframe preview & Google Sign-In popup compatibility)
  app.use((req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    res.setHeader('Content-Security-Policy', cspHeader);
    if (req.secure || req.get('x-forwarded-proto') === 'https') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.use(express.json({ limit: '8kb' }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err) {
      res.setHeader('Cache-Control', 'no-store');
      res.status(400).json({ error: 'Invalid JSON request payload.' });
      return;
    }
    next(err);
  });

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const ip = getClientIp(req);
    const gate = consumeRateLimit(apiRateBuckets, ip, API_MAX_REQUESTS, API_WINDOW_MS);
    if (!gate.allowed) {
      res.setHeader('Retry-After', String(gate.retryAfterSec));
      res.setHeader('Cache-Control', 'no-store');
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true });
  });

  app.post('/api/tts/punjabi', async (req: Request, res: Response) => {
    try {
      if (!isSameOriginPost(req)) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(403).json({ error: 'Cross-origin audio requests are not permitted.' });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const lafzId = typeof body.lafzId === 'string' ? body.lafzId.trim() : '';
      const mode: TtsMode = body.mode === 'example' ? 'example' : 'word';
      const dialect: TtsDialect = body.dialect === 'pothohari' ? 'pothohari' : 'majhi';

      if (!lafzId || !/^[a-zA-Z0-9_-]{1,32}$/.test(lafzId)) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(400).json({ error: 'Valid word identifier is required.' });
        return;
      }

      const entry = lafzMap.get(lafzId);
      if (!entry) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(404).json({ error: 'Word entry not found.' });
        return;
      }

      const spokenText =
        mode === 'example' ? entry.exampleShahmukhi : `${entry.shahmukhiVoweled}۔`;
      const cacheKey = `lafz:${entry.id}:${mode}:${dialect}`;

      const cached = getCachedWav(cacheKey);
      if (cached) {
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(cached);
        return;
      }

      const ip = getClientIp(req);
      const ttsGate = consumeRateLimit(
        ttsUncachedBuckets,
        ip,
        TTS_UNCACHED_MAX_REQUESTS,
        TTS_UNCACHED_WINDOW_MS
      );
      if (!ttsGate.allowed) {
        res.setHeader('Retry-After', String(ttsGate.retryAfterSec));
        res.setHeader('Cache-Control', 'no-store');
        res.status(429).json({
          error: 'Voice generation limit reached temporarily. Please try again shortly.',
        });
        return;
      }

      const client = getTtsClient();
      if (!client) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(503).json({
          error: 'Punjabi voice synthesis is not configured in this environment.',
        });
        return;
      }

      let pending = inFlightTts.get(cacheKey);
      if (!pending) {
        pending = (async () => {
          const wavBuffer = await generateTtsWavWithRetry(
            client,
            spokenText,
            dialect,
            mode
          );
          if (wavBuffer) {
            setCachedWav(cacheKey, wavBuffer);
          }
          return wavBuffer;
        })();

        inFlightTts.set(cacheKey, pending);
        void pending.finally(() => {
          inFlightTts.delete(cacheKey);
        });
      }

      const wavBuffer = await pending;
      if (!wavBuffer) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({
          error: 'Voice model did not return audio data. Please try again.',
        });
        return;
      }

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(wavBuffer);
    } catch (err) {
      const apiErr = err as { status?: number; code?: number };
      const status = apiErr?.status ?? apiErr?.code;
      console.error('Punjabi TTS request error status:', status ?? 'unknown');
      res.setHeader('Cache-Control', 'no-store');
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
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ error: 'API route not found.' });
  });

  if (isProduction) {
    const distDir = path.resolve(process.cwd(), 'dist');
    const indexHtmlPath = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir, { dotfiles: 'ignore' }));
    app.get('*', (_req: Request, res: Response) => {
      if (!indexHtmlPath.startsWith(distDir + path.sep)) {
        res.status(404).end();
        return;
      }
      res.sendFile(indexHtmlPath);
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
    console.log(`Jugnu server running on http://0.0.0.0:${PORT}`);
  });
}

createApp().catch(() => {
  console.error('Server startup failure.');
  process.exit(1);
});
