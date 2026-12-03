import rawDataset from '../data/aajDaLafz.json';

export interface AajDaLafzEntry {
  id: string;
  shahmukhiVoweled: string;
  shahmukhiPlain: string;
  roman: string;
  phonetic: string;
  speechHint: string;
  english: string;
  urduEquivalent: string;
  partOfSpeech: string;
  challengeTitle: string;
  challengePrompt: string;
  exampleShahmukhi: string;
  exampleRoman: string;
  exampleEnglish: string;
}

export interface LafzStreakState {
  streakCount: number;
  lastCheckInDate: string | null;
  checkedInDates: string[];
}

export const AAJ_DA_LAFZ_LIST: AajDaLafzEntry[] = rawDataset as AajDaLafzEntry[];

const LAFZ_STREAK_STORAGE_KEY = 'chaah_shahmukhi_lafz_streak_v1';

/** Local calendar date string YYYY-MM-DD based strictly on user's local clock */
export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getYesterdayLocalDateKey(now: Date = new Date()): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return getLocalDateKey(yesterday);
}

/** DST-safe integer day index anchored to user's local calendar date */
export function getLocalEpochDay(now: Date = new Date()): number {
  return Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000
  );
}

/** Deterministic 24-hour rotation anchored to user's local midnight */
export function getWordOfTheDay(now: Date = new Date()): {
  entry: AajDaLafzEntry;
  dayNumber: number;
  totalWords: number;
  localDateKey: string;
} {
  const epochDay = getLocalEpochDay(now);
  const len = AAJ_DA_LAFZ_LIST.length;
  const idx = ((epochDay % len) + len) % len;
  return {
    entry: AAJ_DA_LAFZ_LIST[idx],
    dayNumber: idx + 1,
    totalWords: len,
    localDateKey: getLocalDateKey(now),
  };
}

export function getTomorrowWordOfTheDay(now: Date = new Date()): {
  entry: AajDaLafzEntry;
  dayNumber: number;
  totalWords: number;
  localDateKey: string;
} {
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return getWordOfTheDay(tomorrow);
}

export function getTimeUntilLocalMidnight(now: Date = new Date()): {
  hours: number;
  minutes: number;
} {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  const diffMs = Math.max(0, nextMidnight.getTime() - now.getTime());
  const totalMinutes = Math.floor(diffMs / 60_000);
  return {
    hours: Math.floor(totalMinutes / 60),
    minutes: totalMinutes % 60,
  };
}

export type LafzAudioMode = 'word' | 'example';
export type LafzAudioDialect = 'majhi' | 'pothohari';

const clientAudioBufferCache = new Map<string, ArrayBuffer>();
const clientAudioUrlCache = new Map<string, string>();
let activeAudioElement: HTMLAudioElement | null = null;
let activeBufferSource: AudioBufferSourceNode | null = null;
let sharedPlaybackCtx: AudioContext | null = null;
let activePlaybackSeq = 0;

function ensureUnlockedAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedPlaybackCtx) {
    sharedPlaybackCtx = new Ctx();
  }
  if (sharedPlaybackCtx.state === 'suspended') {
    void sharedPlaybackCtx.resume().catch(() => {
      // ignore resume error when blocked
    });
  }
  return sharedPlaybackCtx;
}

export function stopPunjabiAccentAudio(): void {
  activePlaybackSeq += 1;
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.currentTime = 0;
    } catch {
      // ignore cleanup error
    }
    activeAudioElement = null;
  }
  if (activeBufferSource) {
    try {
      activeBufferSource.stop();
      activeBufferSource.disconnect();
    } catch {
      // ignore cleanup error
    }
    activeBufferSource = null;
  }
}

async function fetchPunjabiAudioWithRetry(
  entryId: string,
  mode: LafzAudioMode,
  dialect: LafzAudioDialect
): Promise<Response> {
  const payload = JSON.stringify({
    lafzId: entryId,
    mode,
    dialect,
  });

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const response = await fetch('/api/tts/punjabi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: payload,
      });

      if (
        attempt === 0 &&
        (response.status === 502 || response.status === 503 || response.status === 504)
      ) {
        await new Promise((r) => window.setTimeout(r, 550));
        continue;
      }
      return response;
    } catch (err) {
      if (attempt === 0) {
        await new Promise((r) => window.setTimeout(r, 550));
        continue;
      }
      throw err;
    }
  }

  return fetch('/api/tts/punjabi', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: payload,
  });
}

async function playViaAudioContext(
  ctx: AudioContext,
  wavBytes: ArrayBuffer,
  seq: number,
  onStart?: () => void,
  onEnd?: () => void
): Promise<boolean> {
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const decoded = await ctx.decodeAudioData(wavBytes.slice(0));
    if (seq !== activePlaybackSeq) return true;

    const source = ctx.createBufferSource();
    source.buffer = decoded;
    source.connect(ctx.destination);
    activeBufferSource = source;

    source.onended = () => {
      if (activeBufferSource === source) {
        activeBufferSource = null;
      }
      if (seq === activePlaybackSeq) {
        onEnd?.();
      }
    };

    onStart?.();
    source.start(0);
    return true;
  } catch {
    return false;
  }
}

/** Play authentic Pakistani Punjabi-accented pronunciation via server-side Gemini TTS */
export async function playPunjabiAccentAudio(
  entry: AajDaLafzEntry,
  options: {
    mode?: LafzAudioMode;
    dialect?: LafzAudioDialect;
    onLoading?: () => void;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }
): Promise<void> {
  if (typeof window === 'undefined') return;

  const mode: LafzAudioMode = options.mode === 'example' ? 'example' : 'word';
  const dialect: LafzAudioDialect =
    options.dialect === 'pothohari' ? 'pothohari' : 'majhi';
  const cacheKey = `${entry.id}:${mode}:${dialect}`;

  // Prime AudioContext synchronously inside user gesture so delayed async playback works on mobile
  const unlockedCtx = ensureUnlockedAudioContext();

  stopPunjabiAccentAudio();
  const seq = activePlaybackSeq;

  try {
    let audioUrl = clientAudioUrlCache.get(cacheKey);
    let audioBytes = clientAudioBufferCache.get(cacheKey);

    if (!audioUrl || !audioBytes) {
      options.onLoading?.();
      const response = await fetchPunjabiAudioWithRetry(entry.id, mode, dialect);

      if (seq !== activePlaybackSeq) return;

      if (!response.ok) {
        let errorMessage = 'Unable to load Punjabi accent audio right now.';
        try {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error) errorMessage = payload.error;
        } catch {
          // ignore non-JSON error body
        }
        options.onEnd?.();
        options.onError?.(`${errorMessage} (Phonetic: /${entry.phonetic}/)`);
        return;
      }

      audioBytes = await response.arrayBuffer();
      if (seq !== activePlaybackSeq) return;
      const wavBlob = new Blob([audioBytes], { type: 'audio/wav' });
      audioUrl = URL.createObjectURL(wavBlob);
      clientAudioBufferCache.set(cacheKey, audioBytes);
      clientAudioUrlCache.set(cacheKey, audioUrl);
    }

    const audio = new Audio(audioUrl);
    activeAudioElement = audio;

    audio.onended = () => {
      if (activeAudioElement === audio) {
        activeAudioElement = null;
      }
      if (seq === activePlaybackSeq) {
        options.onEnd?.();
      }
    };

    audio.onerror = () => {
      if (activeAudioElement === audio) {
        activeAudioElement = null;
      }
      clientAudioUrlCache.delete(cacheKey);
      if (seq === activePlaybackSeq) {
        options.onEnd?.();
        options.onError?.(`Audio playback failed. Phonetic guide: /${entry.phonetic}/`);
      }
    };

    try {
      options.onStart?.();
      await audio.play();
    } catch {
      if (activeAudioElement === audio) {
        activeAudioElement = null;
      }
      if (unlockedCtx && audioBytes) {
        const played = await playViaAudioContext(
          unlockedCtx,
          audioBytes,
          seq,
          options.onStart,
          options.onEnd
        );
        if (played) return;
      }
      throw new Error('Playback blocked');
    }
  } catch {
    if (seq === activePlaybackSeq) {
      options.onEnd?.();
      options.onError?.(`Voice request failed. Phonetic guide: /${entry.phonetic}/`);
    }
  }
}

