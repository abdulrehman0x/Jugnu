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

const clientAudioUrlCache = new Map<string, string>();
let activeAudioElement: HTMLAudioElement | null = null;
let activePlaybackSeq = 0;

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

  stopPunjabiAccentAudio();
  const seq = activePlaybackSeq;

  try {
    let audioUrl = clientAudioUrlCache.get(cacheKey);

    if (!audioUrl) {
      options.onLoading?.();
      const response = await fetch('/api/tts/punjabi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          lafzId: entry.id,
          mode,
          dialect,
        }),
      });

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

      const wavBlob = await response.blob();
      if (seq !== activePlaybackSeq) return;
      audioUrl = URL.createObjectURL(wavBlob);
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

    options.onStart?.();
    await audio.play();
  } catch {
    if (seq === activePlaybackSeq) {
      options.onEnd?.();
      options.onError?.(`Voice request failed. Phonetic guide: /${entry.phonetic}/`);
    }
  }
}

