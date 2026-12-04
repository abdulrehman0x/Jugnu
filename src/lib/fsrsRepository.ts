import {
  Card,
  createEmptyCard,
  fsrs,
  Grade,
  Rating,
  State,
} from 'ts-fsrs';
import { CourseLevel, Dialect, ScaffoldingStage } from '../types/learning';
import { ALL_PHRASES } from '../data/curriculum';

export const STREAK_FREEZE_COST = 30;
export const STICKER_UNLOCK_COST = 40;
export const MAX_STREAK_FREEZES = 5;

export interface StoredFsrsCard {
  phraseId: string;
  due: string;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: State;
  last_review?: string;
}

export interface UserProgressState {
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  learningGoal: CourseLevel;
  onboardingCompleted: boolean;
  streakDays: number;
  bestStreakDays: number;
  streakFreezes: number;
  lastActiveDate: string;
  lastLessonDate: string;
  lastReviewDate: string;
  lastWordCheckInDate: string;
  mohars: number;
  completedLessons: string[];
  lessonCrowns: Record<string, number>;
  unlockedStickers: string[];
  fsrsCards: Record<string, StoredFsrsCard>;
  totalExercisesSolved: number;
}

export interface ProgressRepository {
  load(): UserProgressState;
  save(state: UserProgressState): void;
  reset(): UserProgressState;
}

const STORAGE_KEY = 'chaah_shahmukhi_progress_v1';

const scheduler = fsrs({
  enable_fuzz: false,
  enable_short_term: true,
});

function parseDateKeyMs(dateKey: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return null;
  const [y, m, d] = dateKey.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export function getCalendarDayGap(earlierKey: string, laterKey: string): number | null {
  const t1 = parseDateKeyMs(earlierKey);
  const t2 = parseDateKeyMs(laterKey);
  if (t1 === null || t2 === null) return null;
  return Math.round((t2 - t1) / 86_400_000);
}

export function serializeCard(phraseId: string, card: Card): StoredFsrsCard {
  return {
    phraseId,
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : undefined,
  };
}

export function deserializeCard(stored: StoredFsrsCard): Card {
  return {
    due: new Date(stored.due),
    stability: stored.stability,
    difficulty: stored.difficulty,
    scheduled_days: stored.scheduled_days,
    learning_steps: stored.learning_steps,
    reps: stored.reps,
    lapses: stored.lapses,
    state: stored.state,
    last_review: stored.last_review ? new Date(stored.last_review) : undefined,
  };
}

export function createInitialState(): UserProgressState {
  return {
    dialect: 'majhi',
    scaffolding: 1,
    learningGoal: 'A1',
    onboardingCompleted: false,
    streakDays: 0,
    bestStreakDays: 0,
    streakFreezes: 0,
    lastActiveDate: '',
    lastLessonDate: '',
    lastReviewDate: '',
    lastWordCheckInDate: '',
    mohars: 0,
    completedLessons: [],
    lessonCrowns: {},
    unlockedStickers: [],
    fsrsCards: {},
    totalExercisesSolved: 0,
  };
}

function isUnplayedLegacySeed(parsed: Partial<UserProgressState>): boolean {
  const noLessons = !parsed.completedLessons || parsed.completedLessons.length === 0;
  const noSolved = (parsed.totalExercisesSolved ?? 0) === 0;
  const noStickers = !parsed.unlockedStickers || parsed.unlockedStickers.length === 0;
  const legacySeedNumbers = parsed.streakDays === 3 && parsed.mohars === 60;
  const cardValues = Object.values(parsed.fsrsCards ?? {});
  const onlyStarterCards =
    cardValues.length <= 4 && cardValues.every((c) => c.reps === 0 && c.lapses === 0);
  return noLessons && noSolved && noStickers && legacySeedNumbers && onlyStarterCards;
}

export class LocalStorageProgressRepository implements ProgressRepository {
  load(): UserProgressState {
    if (typeof window === 'undefined') {
      return createInitialState();
    }
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createInitialState();
        this.save(initial);
        return initial;
      }
      const parsed = JSON.parse(raw) as Partial<UserProgressState>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return createInitialState();
      }
      const base = createInitialState();

      if (isUnplayedLegacySeed(parsed)) {
        const cleaned: UserProgressState = {
          ...base,
          dialect: parsed.dialect === 'pothohari' ? 'pothohari' : 'majhi',
          scaffolding: [1, 2, 3].includes(Number(parsed.scaffolding))
            ? (Number(parsed.scaffolding) as ScaffoldingStage)
            : 1,
          learningGoal: ['A1', 'A2', 'B1', 'C1'].includes(String(parsed.learningGoal))
            ? (String(parsed.learningGoal) as CourseLevel)
            : 'A1',
          onboardingCompleted: Boolean(parsed.onboardingCompleted),
        };
        this.save(cleaned);
        return cleaned;
      }

      const safeCrowns: Record<string, number> = {};
      if (parsed.lessonCrowns && typeof parsed.lessonCrowns === 'object' && !Array.isArray(parsed.lessonCrowns)) {
        for (const [k, v] of Object.entries(parsed.lessonCrowns).slice(0, 36)) {
          if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
          safeCrowns[k.slice(0, 64)] = Math.max(0, Math.round(Number(v) || 0));
        }
      }

      const safeCards: Record<string, StoredFsrsCard> = {};
      if (parsed.fsrsCards && typeof parsed.fsrsCards === 'object' && !Array.isArray(parsed.fsrsCards)) {
        for (const [k, v] of Object.entries(parsed.fsrsCards).slice(0, 200)) {
          if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
          if (v && typeof v === 'object') {
            safeCards[k.slice(0, 64)] = v as StoredFsrsCard;
          }
        }
      }

      const onboardingCompleted = Boolean(parsed.onboardingCompleted);
      const savedScaffolding = [1, 2, 3].includes(Number(parsed.scaffolding))
        ? (Number(parsed.scaffolding) as ScaffoldingStage)
        : 1;
      const streakDays = Math.min(3650, Math.max(0, Math.round(Number(parsed.streakDays) || 0)));
      return {
        ...base,
        dialect: parsed.dialect === 'pothohari' ? 'pothohari' : 'majhi',
        scaffolding: onboardingCompleted ? savedScaffolding : 1,
        learningGoal: ['A1', 'A2', 'B1', 'C1'].includes(String(parsed.learningGoal))
          ? (String(parsed.learningGoal) as CourseLevel)
          : 'A1',
        onboardingCompleted,
        streakDays,
        bestStreakDays: Math.min(
          3650,
          Math.max(streakDays, Math.round(Number(parsed.bestStreakDays) || 0))
        ),
        streakFreezes: Math.min(
          MAX_STREAK_FREEZES,
          Math.max(0, Math.round(Number(parsed.streakFreezes) || 0))
        ),
        lastActiveDate: typeof parsed.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastActiveDate) ? parsed.lastActiveDate : '',
        lastLessonDate: typeof parsed.lastLessonDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastLessonDate) ? parsed.lastLessonDate : '',
        lastReviewDate: typeof parsed.lastReviewDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastReviewDate) ? parsed.lastReviewDate : '',
        lastWordCheckInDate:
          typeof parsed.lastWordCheckInDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastWordCheckInDate) ? parsed.lastWordCheckInDate : '',
        mohars: Math.min(1000000, Math.max(0, Math.round(Number(parsed.mohars) || 0))),
        fsrsCards: safeCards,
        completedLessons: Array.isArray(parsed.completedLessons)
          ? parsed.completedLessons.slice(0, 36).map((s) => String(s).slice(0, 64))
          : [],
        lessonCrowns: safeCrowns,
        unlockedStickers: Array.isArray(parsed.unlockedStickers)
          ? parsed.unlockedStickers.slice(0, 12).map((s) => String(s).slice(0, 64))
          : [],
        totalExercisesSolved: Math.min(
          1000000,
          Math.max(0, Math.round(Number(parsed.totalExercisesSolved) || 0))
        ),
      };
    } catch {
      return createInitialState();
    }
  }

  save(state: UserProgressState): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }

  reset(): UserProgressState {
    const fresh = createInitialState();
    this.save(fresh);
    return fresh;
  }
}

export const progressRepository = new LocalStorageProgressRepository();

export function applyDailyActivityToProgress(
  prev: UserProgressState,
  kind: 'lesson' | 'review' | 'word',
  todayKey: string,
  yesterdayKey: string
): { next: UserProgressState; freezeUsedCount: number } {
  let nextStreak = prev.streakDays;
  let nextFreezes = prev.streakFreezes;
  let freezeUsedCount = 0;

  if (!prev.lastActiveDate) {
    nextStreak = Math.max(1, prev.streakDays);
  } else if (prev.lastActiveDate === todayKey) {
    nextStreak = Math.max(1, prev.streakDays);
  } else if (prev.lastActiveDate === yesterdayKey) {
    nextStreak = prev.streakDays + 1;
  } else {
    const dayGap = getCalendarDayGap(prev.lastActiveDate, todayKey);
    const missedDays = dayGap && dayGap > 1 ? dayGap - 1 : 1;
    if (prev.streakDays > 0 && prev.streakFreezes >= missedDays) {
      nextFreezes = prev.streakFreezes - missedDays;
      freezeUsedCount = missedDays;
      nextStreak = prev.streakDays + 1;
    } else if (prev.streakDays > 0 && prev.streakFreezes > 0 && missedDays <= 2) {
      // One Chai Freeze covers up to a brief 2-day pause gracefully
      nextFreezes = prev.streakFreezes - 1;
      freezeUsedCount = 1;
      nextStreak = prev.streakDays + 1;
    } else {
      // Never erase lessons, Mohars, stickers, or best streak; start a fresh active run at 1
      nextStreak = 1;
    }
  }

  const nextBest = Math.max(prev.bestStreakDays || 0, nextStreak);

  return {
    freezeUsedCount,
    next: {
      ...prev,
      streakDays: nextStreak,
      bestStreakDays: nextBest,
      streakFreezes: nextFreezes,
      lastActiveDate: todayKey,
      lastLessonDate: kind === 'lesson' ? todayKey : prev.lastLessonDate,
      lastReviewDate: kind === 'review' ? todayKey : prev.lastReviewDate,
      lastWordCheckInDate: kind === 'word' ? todayKey : prev.lastWordCheckInDate,
    },
  };
}

export function schedulePhraseReview(
  currentCards: Record<string, StoredFsrsCard>,
  phraseId: string,
  grade: Grade,
  now: Date = new Date()
): Record<string, StoredFsrsCard> {
  const existing = currentCards[phraseId];
  const card = existing ? deserializeCard(existing) : createEmptyCard(now);
  const result = scheduler.next(card, now, grade);
  return {
    ...currentCards,
    [phraseId]: serializeCard(phraseId, result.card),
  };
}

export function previewPhraseIntervals(
  stored: StoredFsrsCard | undefined,
  now: Date = new Date()
): Record<Grade, string> {
  const card = stored ? deserializeCard(stored) : createEmptyCard(now);
  const preview = scheduler.repeat(card, now);

  const formatDelta = (due: Date): string => {
    const diffMs = Math.max(0, due.getTime() - now.getTime());
    const diffMins = Math.round(diffMs / 60000);
    if (diffMins < 60) {
      return `${Math.max(1, diffMins)}m`;
    }
    const diffHours = Math.round(diffMins / 60);
    if (diffHours < 24) {
      return `${diffHours}h`;
    }
    const diffDays = Math.round(diffHours / 24);
    return `${diffDays}d`;
  };

  return {
    [Rating.Again]: formatDelta(preview[Rating.Again].card.due),
    [Rating.Hard]: formatDelta(preview[Rating.Hard].card.due),
    [Rating.Good]: formatDelta(preview[Rating.Good].card.due),
    [Rating.Easy]: formatDelta(preview[Rating.Easy].card.due),
  };
}

export function getDuePhraseIds(
  cards: Record<string, StoredFsrsCard>,
  now: Date = new Date()
): string[] {
  const dueIds = Object.values(cards)
    .filter((c) => new Date(c.due).getTime() <= now.getTime())
    .sort((a, b) => new Date(a.due).getTime() - new Date(b.due).getTime())
    .map((c) => c.phraseId);

  return dueIds;
}

export function enrollLessonPhrasesInFsrs(
  currentCards: Record<string, StoredFsrsCard>,
  lessonId: string,
  missedPhraseIds: string[],
  now: Date = new Date()
): Record<string, StoredFsrsCard> {
  let updated = { ...currentCards };
  const lessonPhrases = ALL_PHRASES.filter((p) => p.lessonId === lessonId);

  for (const phrase of lessonPhrases) {
    const wasMissed = missedPhraseIds.includes(phrase.id);
    if (wasMissed) {
      // Missed phrases get Rating.Again so they resurface right away in Review Deck
      updated = schedulePhraseReview(updated, phrase.id, Rating.Again, now);
    } else if (!updated[phrase.id]) {
      // Newly learned phrases start with Rating.Good
      updated = schedulePhraseReview(updated, phrase.id, Rating.Good, now);
    }
  }

  return updated;
}

export { Rating, State };
export type { Grade };
