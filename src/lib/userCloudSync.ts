import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  createInitialState,
  StoredFsrsCard,
  UserProgressState,
} from './fsrsRepository';
import { CourseLevel, Dialect, ScaffoldingStage } from '../types/learning';

export interface CloudUserProfile {
  uid: string;
  email: string;
  displayName: string;
  authProvider: 'google' | 'password';
}

function sanitizeDisplayName(raw: string | null | undefined, email?: string | null): string {
  const fallback = email ? email.split('@')[0] : 'Punjabi Learner';
  const cleaned = (raw || fallback)
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, 80);
  return cleaned.length > 0 ? cleaned : 'Punjabi Learner';
}

function sanitizeEmail(raw: string | null | undefined): string {
  const cleaned = (raw || '').replace(/[\u0000-\u001F\u007F\s]/g, '').slice(0, 254);
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleaned) ? cleaned : '';
}

function sanitizeFsrsCards(
  cards: Record<string, StoredFsrsCard>
): Record<string, Record<string, unknown>> {
  const entries = Object.entries(cards).slice(0, 200);
  const cleaned: Record<string, Record<string, unknown>> = {};
  for (const [key, card] of entries) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    const safeCard: Record<string, unknown> = {
      phraseId: String(card.phraseId).slice(0, 64),
      due: String(card.due),
      stability: Number(card.stability) || 0,
      difficulty: Number(card.difficulty) || 0,
      scheduled_days: Math.max(0, Math.round(Number(card.scheduled_days) || 0)),
      learning_steps: Math.max(0, Math.round(Number(card.learning_steps) || 0)),
      reps: Math.max(0, Math.round(Number(card.reps) || 0)),
      lapses: Math.max(0, Math.round(Number(card.lapses) || 0)),
      state: Number(card.state) || 0,
    };
    if (card.last_review) {
      safeCard.last_review = String(card.last_review);
    }
    cleaned[key.slice(0, 64)] = safeCard;
  }
  return cleaned;
}

function sanitizeOptionalDate(val: unknown): string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : '';
}

function sanitizeProgressForCloud(state: UserProgressState, uid: string) {
  const lastActiveDate = sanitizeOptionalDate(state.lastActiveDate);
  const lastLessonDate = sanitizeOptionalDate(state.lastLessonDate);
  const lastReviewDate = sanitizeOptionalDate(state.lastReviewDate);
  const lastWordCheckInDate = sanitizeOptionalDate(state.lastWordCheckInDate);

  const safeCrowns: Record<string, number> = {};
  for (const [k, v] of Object.entries(state.lessonCrowns).slice(0, 36)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    safeCrowns[k.slice(0, 64)] = Math.max(0, Math.round(Number(v) || 0));
  }

  const streakDays = Math.min(3650, Math.max(0, Math.round(state.streakDays || 0)));

  return {
    uid: uid.slice(0, 128),
    dialect: (state.dialect === 'pothohari' ? 'pothohari' : 'majhi') as Dialect,
    scaffolding: ([1, 2, 3].includes(state.scaffolding)
      ? state.scaffolding
      : 1) as ScaffoldingStage,
    learningGoal: (['A1', 'A2', 'B1', 'C1'].includes(state.learningGoal)
      ? state.learningGoal
      : 'A1') as CourseLevel,
    onboardingCompleted: Boolean(state.onboardingCompleted),
    streakDays,
    bestStreakDays: Math.min(
      3650,
      Math.max(streakDays, Math.round(state.bestStreakDays || 0))
    ),
    streakFreezes: Math.min(5, Math.max(0, Math.round(state.streakFreezes || 0))),
    lastActiveDate,
    lastLessonDate,
    lastReviewDate,
    lastWordCheckInDate,
    mohars: Math.min(1000000, Math.max(0, Math.round(state.mohars || 0))),
    completedLessons: state.completedLessons.slice(0, 36).map((s) => String(s).slice(0, 64)),
    lessonCrowns: safeCrowns,
    unlockedStickers: state.unlockedStickers.slice(0, 12).map((s) => String(s).slice(0, 64)),
    fsrsCards: sanitizeFsrsCards(state.fsrsCards),
    totalExercisesSolved: Math.min(
      1000000,
      Math.max(0, Math.round(state.totalExercisesSolved || 0))
    ),
  };
}

export async function syncPrivateAccount(
  user: User,
  overrideDisplayName?: string
): Promise<CloudUserProfile> {
  const authProvider: 'google' | 'password' = user.providerData.some(
    (p) => p.providerId === 'google.com'
  )
    ? 'google'
    : 'password';

  const profile: CloudUserProfile = {
    uid: user.uid,
    email: sanitizeEmail(user.email),
    displayName: sanitizeDisplayName(overrideDisplayName ?? user.displayName, user.email),
    authProvider,
  };

  if (!user.emailVerified) {
    return profile;
  }

  const accountPath = `users/${user.uid}/private/account`;
  const accountRef = doc(db, 'users', user.uid, 'private', 'account');

  try {
    const snap = await getDoc(accountRef);
    if (!snap.exists()) {
      await setDoc(accountRef, {
        ...profile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data() as Partial<CloudUserProfile>;
      const resolvedName = sanitizeDisplayName(
        overrideDisplayName ?? existing.displayName ?? user.displayName,
        user.email
      );
      profile.displayName = resolvedName;
      await updateDoc(accountRef, {
        displayName: resolvedName,
        email: profile.email,
        authProvider: profile.authProvider,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, accountPath);
  }

  return profile;
}

export async function loadCloudProgress(
  user: User
): Promise<{ progress: UserProgressState; isNewUser: boolean } | null> {
  if (!user.emailVerified) {
    return null;
  }

  const progressPath = `users/${user.uid}/progress/main`;
  const progressRef = doc(db, 'users', user.uid, 'progress', 'main');

  try {
    const snap = await getDoc(progressRef);
    if (!snap.exists()) {
      return { progress: createInitialState(), isNewUser: true };
    }
    const raw = snap.data() as Partial<UserProgressState>;
    const base = createInitialState();
    const streakDays = typeof raw.streakDays === 'number' ? raw.streakDays : base.streakDays;
    return {
      isNewUser: !raw.onboardingCompleted,
      progress: {
        ...base,
        dialect: raw.dialect === 'pothohari' ? 'pothohari' : 'majhi',
        scaffolding: [1, 2, 3].includes(Number(raw.scaffolding))
          ? (Number(raw.scaffolding) as ScaffoldingStage)
          : 1,
        learningGoal: ['A1', 'A2', 'B1', 'C1'].includes(String(raw.learningGoal))
          ? (String(raw.learningGoal) as CourseLevel)
          : 'A1',
        onboardingCompleted: Boolean(raw.onboardingCompleted),
        streakDays,
        bestStreakDays: Math.max(
          streakDays,
          typeof raw.bestStreakDays === 'number' ? raw.bestStreakDays : 0
        ),
        streakFreezes:
          typeof raw.streakFreezes === 'number' ? Math.max(0, raw.streakFreezes) : 0,
        lastActiveDate:
          typeof raw.lastActiveDate === 'string'
            ? raw.lastActiveDate
            : base.lastActiveDate,
        lastLessonDate:
          typeof raw.lastLessonDate === 'string' ? raw.lastLessonDate : '',
        lastReviewDate:
          typeof raw.lastReviewDate === 'string' ? raw.lastReviewDate : '',
        lastWordCheckInDate:
          typeof raw.lastWordCheckInDate === 'string' ? raw.lastWordCheckInDate : '',
        mohars: typeof raw.mohars === 'number' ? raw.mohars : base.mohars,
        completedLessons: Array.isArray(raw.completedLessons) ? raw.completedLessons : [],
        lessonCrowns:
          raw.lessonCrowns && typeof raw.lessonCrowns === 'object' ? raw.lessonCrowns : {},
        unlockedStickers: Array.isArray(raw.unlockedStickers) ? raw.unlockedStickers : [],
        fsrsCards:
          raw.fsrsCards && typeof raw.fsrsCards === 'object'
            ? (raw.fsrsCards as Record<string, StoredFsrsCard>)
            : base.fsrsCards,
        totalExercisesSolved:
          typeof raw.totalExercisesSolved === 'number' ? raw.totalExercisesSolved : 0,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, progressPath);
  }
}

export async function saveCloudProgress(
  user: User,
  state: UserProgressState
): Promise<void> {
  if (!user.emailVerified) {
    return;
  }

  const progressPath = `users/${user.uid}/progress/main`;
  const progressRef = doc(db, 'users', user.uid, 'progress', 'main');
  const payload = sanitizeProgressForCloud(state, user.uid);

  try {
    const snap = await getDoc(progressRef);
    if (!snap.exists()) {
      await setDoc(progressRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(progressRef, {
        dialect: payload.dialect,
        scaffolding: payload.scaffolding,
        learningGoal: payload.learningGoal,
        onboardingCompleted: payload.onboardingCompleted,
        streakDays: payload.streakDays,
        bestStreakDays: payload.bestStreakDays,
        streakFreezes: payload.streakFreezes,
        lastActiveDate: payload.lastActiveDate,
        lastLessonDate: payload.lastLessonDate,
        lastReviewDate: payload.lastReviewDate,
        lastWordCheckInDate: payload.lastWordCheckInDate,
        mohars: payload.mohars,
        completedLessons: payload.completedLessons,
        lessonCrowns: payload.lessonCrowns,
        unlockedStickers: payload.unlockedStickers,
        fsrsCards: payload.fsrsCards,
        totalExercisesSolved: payload.totalExercisesSolved,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, progressPath);
  }
}
