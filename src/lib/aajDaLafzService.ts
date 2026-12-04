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

export interface RecordedAudioSources {
  mp3: string;
  ogg?: string;
  m4a?: string;
}

/**
 * Manifest of verified native Pakistani Punjabi recordings stored under public/audio/.
 * Add entries only when real <id>.mp3 + <id>.ogg or <id>.m4a files exist in public/audio/.
 * When an entry has no recording here, UI hides Play buttons and displays phonetic spelling only.
 */
export const LAFZ_AUDIO_RECORDINGS: Readonly<Record<string, RecordedAudioSources>> = {};

let activeAudioElement: HTMLAudioElement | null = null;
let activePlaybackSeq = 0;

function getRecordingKey(
  entryId: string,
  mode: LafzAudioMode,
  dialect: LafzAudioDialect
): string[] {
  return [
    `${entryId}-${dialect}-${mode}`,
    `${entryId}-${mode}`,
    ...(mode === 'word' ? [`${entryId}-${dialect}`, entryId] : []),
  ];
}

export function getWordAudioSources(
  entryId: string,
  mode: LafzAudioMode = 'word',
  dialect: LafzAudioDialect = 'majhi'
): RecordedAudioSources | null {
  for (const key of getRecordingKey(entryId, mode, dialect)) {
    const sources = LAFZ_AUDIO_RECORDINGS[key];
    if (sources?.mp3 && (sources.ogg || sources.m4a)) {
      return sources;
    }
  }
  return null;
}

export function hasWordAudioRecording(
  entryId: string,
  mode: LafzAudioMode = 'word',
  dialect: LafzAudioDialect = 'majhi'
): boolean {
  return getWordAudioSources(entryId, mode, dialect) !== null;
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
}

/**
 * Play authentic native Pakistani Punjabi recording from public/audio/ (.mp3 + .ogg/.m4a)
 * synchronously inside the user-gesture click handler.
 * Never falls back to text-to-speech from another language.
 */
export function playPunjabiAccentAudio(
  entry: AajDaLafzEntry,
  options: {
    mode?: LafzAudioMode;
    dialect?: LafzAudioDialect;
    onLoading?: () => void;
    onStart?: () => void;
    onEnd?: () => void;
    onError?: (message: string) => void;
  }
): void {
  if (typeof window === 'undefined') return;

  const mode: LafzAudioMode = options.mode === 'example' ? 'example' : 'word';
  const dialect: LafzAudioDialect =
    options.dialect === 'pothohari' ? 'pothohari' : 'majhi';

  const sources = getWordAudioSources(entry.id, mode, dialect);
  if (!sources) {
    console.info('[Jugnu Audio] No native recording registered for word:', {
      entryId: entry.id,
      mode,
      dialect,
      expectedPaths: [`/audio/${entry.id}.mp3`, `/audio/${entry.id}.ogg`],
    });
    options.onEnd?.();
    return;
  }

  stopPunjabiAccentAudio();
  const seq = activePlaybackSeq;

  const candidateUrls = [sources.mp3, sources.ogg, sources.m4a].filter(
    (u): u is string => Boolean(u)
  );
  console.info('[Jugnu Audio] Play audio clicked — candidate URLs:', candidateUrls);

  const audio = document.createElement('audio');
  audio.preload = 'auto';

  const appendSource = (src: string | undefined, type: string) => {
    if (!src) return;
    const sourceEl = document.createElement('source');
    sourceEl.src = src;
    sourceEl.type = type;
    audio.appendChild(sourceEl);
  };

  appendSource(sources.ogg, 'audio/ogg');
  appendSource(sources.m4a, 'audio/mp4');
  appendSource(sources.mp3, 'audio/mpeg');

  activeAudioElement = audio;

  const reportPlaybackFailure = (err: unknown) => {
    const failedUrl = audio.currentSrc || sources.mp3;
    const mediaErr = audio.error
      ? { code: audio.error.code, message: audio.error.message }
      : null;
    console.error('[Jugnu Audio] Playback failed:', {
      url: failedUrl,
      candidateUrls,
      mediaError: mediaErr,
      error: err instanceof Error ? `${err.name}: ${err.message}` : String(err),
    });
    if (activeAudioElement === audio) {
      activeAudioElement = null;
    }
    if (seq === activePlaybackSeq) {
      options.onEnd?.();
      options.onError?.(`Unable to play ${failedUrl}`);
    }
  };

  audio.onended = () => {
    if (activeAudioElement === audio) {
      activeAudioElement = null;
    }
    if (seq === activePlaybackSeq) {
      options.onEnd?.();
    }
  };

  audio.onerror = () => {
    reportPlaybackFailure(new Error('HTMLAudioElement media error'));
  };

  try {
    options.onStart?.();
    const playResult = audio.play();
    if (playResult && typeof playResult.catch === 'function') {
      playResult.catch((err: unknown) => {
        reportPlaybackFailure(err);
      });
    }
  } catch (err) {
    reportPlaybackFailure(err);
  }
}
