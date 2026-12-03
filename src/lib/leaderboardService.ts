import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { UserProgressState } from './fsrsRepository';
import { getLocalDateKey } from './aajDaLafzService';
import { CourseLevel, Dialect } from '../types/learning';

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  dialect: Dialect;
  learningGoal: CourseLevel;
  mohars: number;
  streakDays: number;
  lastActiveDate: string;
  completedLessonsCount: number;
  updatedAtMs: number;
}

function sanitizePublicDisplayName(raw: string | null | undefined): string {
  const trimmed = (raw || '').replace(/[\u0000-\u001F\u007F]/g, '').trim();
  const withoutEmailDomain = trimmed.includes('@')
    ? trimmed.split('@')[0].replace(/@/g, '').trim()
    : trimmed;
  const bounded = withoutEmailDomain.replace(/@/g, '').slice(0, 80).trim();
  return bounded.length > 0 ? bounded : 'Punjabi Learner';
}

function mapSnapshotDoc(id: string, data: Record<string, unknown>): LeaderboardEntry {
  const updatedAt = data.updatedAt;
  let updatedAtMs = 0;
  if (updatedAt instanceof Timestamp) {
    updatedAtMs = updatedAt.toMillis();
  }

  return {
    uid: typeof data.uid === 'string' && data.uid.length > 0 ? data.uid : id,
    displayName: sanitizePublicDisplayName(
      typeof data.displayName === 'string' ? data.displayName : undefined
    ),
    dialect: data.dialect === 'pothohari' ? 'pothohari' : 'majhi',
    learningGoal: ['A1', 'A2', 'B1', 'C1'].includes(String(data.learningGoal))
      ? (String(data.learningGoal) as CourseLevel)
      : 'A1',
    mohars: Math.min(1000000, Math.max(0, Math.round(Number(data.mohars) || 0))),
    streakDays: Math.min(3650, Math.max(0, Math.round(Number(data.streakDays) || 0))),
    lastActiveDate:
      typeof data.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data.lastActiveDate)
        ? data.lastActiveDate
        : getLocalDateKey(new Date()),
    completedLessonsCount: Math.min(
      36,
      Math.max(0, Math.round(Number(data.completedLessonsCount) || 0))
    ),
    updatedAtMs,
  };
}

export async function syncLeaderboardEntry(
  user: User,
  displayName: string | null | undefined,
  state: UserProgressState
): Promise<void> {
  if (!user.emailVerified) {
    return;
  }

  const path = `leaderboard/${user.uid}`;
  const entryRef = doc(db, 'leaderboard', user.uid);
  const lastActiveDate = /^\d{4}-\d{2}-\d{2}$/.test(state.lastActiveDate)
    ? state.lastActiveDate
    : getLocalDateKey(new Date());

  const safePayload = {
    uid: user.uid.slice(0, 128),
    displayName: sanitizePublicDisplayName(displayName ?? user.displayName),
    dialect: (state.dialect === 'pothohari' ? 'pothohari' : 'majhi') as Dialect,
    learningGoal: (['A1', 'A2', 'B1', 'C1'].includes(state.learningGoal)
      ? state.learningGoal
      : 'A1') as CourseLevel,
    mohars: Math.min(1000000, Math.max(0, Math.round(state.mohars || 0))),
    streakDays: Math.min(3650, Math.max(0, Math.round(state.streakDays || 0))),
    lastActiveDate,
    completedLessonsCount: Math.min(36, Math.max(0, state.completedLessons.length)),
  };

  try {
    const snap = await getDoc(entryRef);
    if (!snap.exists()) {
      await setDoc(entryRef, {
        ...safePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(entryRef, {
        displayName: safePayload.displayName,
        dialect: safePayload.dialect,
        learningGoal: safePayload.learningGoal,
        mohars: safePayload.mohars,
        streakDays: safePayload.streakDays,
        lastActiveDate: safePayload.lastActiveDate,
        completedLessonsCount: safePayload.completedLessonsCount,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeTopMoharsLeaderboard(
  onData: (entries: LeaderboardEntry[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'leaderboard';
  const q = query(
    collection(db, path),
    where('mohars', '>=', 0),
    orderBy('mohars', 'desc'),
    limit(10)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries = snapshot.docs.map((d) =>
        mapSnapshotDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeTopStreakLeaderboard(
  onData: (entries: LeaderboardEntry[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = 'leaderboard';
  const q = query(
    collection(db, path),
    where('streakDays', '>=', 0),
    orderBy('streakDays', 'desc'),
    limit(10)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const entries = snapshot.docs.map((d) =>
        mapSnapshotDoc(d.id, d.data() as Record<string, unknown>)
      );
      onData(entries);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeUserLeaderboardEntry(
  uid: string,
  onData: (entry: LeaderboardEntry | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const path = `leaderboard/${uid}`;
  return onSnapshot(
    doc(db, 'leaderboard', uid),
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      onData(mapSnapshotDoc(snapshot.id, snapshot.data() as Record<string, unknown>));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
