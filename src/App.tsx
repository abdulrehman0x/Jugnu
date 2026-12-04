/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  User,
} from 'firebase/auth';
import { MailCheck, RefreshCw, ShieldCheck } from 'lucide-react';
import { UNITS } from './data/curriculum';
import { Dialect, Lesson, ScaffoldingStage } from './types/learning';
import {
  Grade,
  MAX_STREAK_FREEZES,
  Rating,
  STICKER_UNLOCK_COST,
  STREAK_FREEZE_COST,
  UserProgressState,
  applyDailyActivityToProgress,
  enrollLessonPhrasesInFsrs,
  getDuePhraseIds,
  progressRepository,
  schedulePhraseReview,
} from './lib/fsrsRepository';
import { auth, formatSafeUserError, maskEmail } from './lib/firebase';
import {
  CloudUserProfile,
  loadCloudProgress,
  saveCloudProgress,
  syncPrivateAccount,
} from './lib/userCloudSync';
import { TopHud, AppTab } from './components/navigation/TopHud';
import { SettingsModal } from './components/navigation/SettingsModal';
import { HeritagePath } from './components/path/HeritagePath';
import { TodayOverviewCard } from './components/path/TodayOverviewCard';
import { TodayFinishModal } from './components/path/TodayFinishModal';
import { FunHub, FunSubTab } from './components/fun/FunHub';
import { FeedbackPersona } from './lib/personaFeedbackEngine';
import {
  getLocalDateKey,
  getYesterdayLocalDateKey,
  stopPunjabiAccentAudio,
} from './lib/aajDaLafzService';
import {
  loadSoundMuted,
  saveSoundMuted,
} from './lib/soundEffects';
import { loadCalmMode, saveCalmMode } from './lib/calmMode';
import { syncLeaderboardEntry } from './lib/leaderboardService';
import { AajDaLafzMobileModal } from './components/heritage/AajDaLafzMobileModal';
import { DuskLandingScene, MarginFireflies } from './components/heritage/JugnuBrand';
import type { OnboardingPreferences } from './components/auth/OnboardingAuthPage';

const OnboardingAuthPage = lazy(() =>
  import('./components/auth/OnboardingAuthPage').then((m) => ({
    default: m.OnboardingAuthPage,
  }))
);
const ExerciseRunner = lazy(() =>
  import('./components/lesson/ExerciseRunner').then((m) => ({
    default: m.ExerciseRunner,
  }))
);
const ReviewDeck = lazy(() =>
  import('./components/review/ReviewDeck').then((m) => ({
    default: m.ReviewDeck,
  }))
);
const ScriptLab = lazy(() =>
  import('./components/shahmukhi/ScriptLab').then((m) => ({
    default: m.ScriptLab,
  }))
);

const GUEST_SESSION_KEY = 'chaah_shahmukhi_guest_session';
const PERSONA_STORAGE_KEY = 'chaah_shahmukhi_persona_v1';

const ViewFallback = () => (
  <div className="py-12 flex items-center justify-center">
    <div className="tactile-card rounded-3xl px-6 py-5 bg-[#FFFFFF] text-center space-y-1.5">
      <p dir="rtl" lang="pa-Arab" className="nastaliq-compact text-2xl text-[#BE185D]">
        تیاری ہو رہی اے...
      </p>
      <p className="text-xs font-extrabold text-[#1C1917]">Loading section...</p>
    </div>
  </div>
);

export default function App() {
  const [progress, setProgress] = useState<UserProgressState>(() =>
    progressRepository.load()
  );
  const [activeTab, setActiveTab] = useState<AppTab>('path');
  const [funSubTab, setFunSubTab] = useState<FunSubTab>('police');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showTodayFinishModal, setShowTodayFinishModal] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [soundMuted, setSoundMuted] = useState<boolean>(() => loadSoundMuted());
  const [calmMode, setCalmMode] = useState<boolean>(() => loadCalmMode());
  const [persona, setPersona] = useState<FeedbackPersona>(() => {
    if (typeof window === 'undefined') return 'dramatic_phupho';
    const saved = window.localStorage.getItem(PERSONA_STORAGE_KEY);
    if (
      saved === 'dramatic_phupho' ||
      saved === 'strict_taya' ||
      saved === 'chill_yaar'
    ) {
      return saved;
    }
    return 'dramatic_phupho';
  });

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudProfile, setCloudProfile] = useState<CloudUserProfile | null>(null);
  const [needsPersonalization, setNeedsPersonalization] = useState(false);
  const [guestEntered, setGuestEntered] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.sessionStorage.getItem(GUEST_SESSION_KEY) === '1';
  });
  const [showAuthModalView, setShowAuthModalView] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(max-width: 767px)').matches;
  });
  const [currentDateKey, setCurrentDateKey] = useState<string>(() =>
    getLocalDateKey(new Date())
  );
  const [showMobileLafzPopup, setShowMobileLafzPopup] = useState(false);

  const pendingPrefsRef = useRef<OnboardingPreferences | null>(null);
  const cloudHydratedRef = useRef(false);
  const lastLafzPopupKeyRef = useRef<string | null>(null);
  const shownFinishDateKeyRef = useRef<string | null>(null);

  // Persist locally on every change
  useEffect(() => {
    progressRepository.save(progress);
  }, [progress]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(PERSONA_STORAGE_KEY, persona);
    }
  }, [persona]);

  // Track mobile viewport (< 768px) so Aaj da Lafz popup only triggers on mobile devices
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const handleViewportChange = (event: MediaQueryListEvent) => {
      setIsMobileViewport(event.matches);
    };
    setIsMobileViewport(mq.matches);
    mq.addEventListener('change', handleViewportChange);
    return () => mq.removeEventListener('change', handleViewportChange);
  }, []);

  // Track local calendar day so returning tomorrow (or resuming an open tab) updates today's tasks & popup
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const refreshDateKey = () => {
      const next = getLocalDateKey(new Date());
      setCurrentDateKey((prev) => (prev === next ? prev : next));
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshDateKey();
      }
    };
    const interval = window.setInterval(refreshDateKey, 60_000);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', refreshDateKey);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', refreshDateKey);
    };
  }, []);

  const showToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => {
      setStatusToast((curr) => (curr === msg ? null : curr));
    }, 4200);
  };

  const handleToggleSoundMuted = () => {
    setSoundMuted((prev) => {
      const next = !prev;
      saveSoundMuted(next);
      return next;
    });
  };

  const handleToggleCalmMode = () => {
    setCalmMode((prev) => {
      const next = !prev;
      saveCalmMode(next);
      return next;
    });
  };

  // Listen to Firebase Auth state & hydrate verified user data from Firestore
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setCloudError(null);

      if (!user) {
        cloudHydratedRef.current = false;
        setCloudProfile(null);
        setNeedsPersonalization(false);
        setAuthReady(true);
        return;
      }

      setShowAuthModalView(false);

      if (!user.emailVerified) {
        cloudHydratedRef.current = false;
        setCloudProfile({
          uid: user.uid,
          email: user.email || '',
          displayName:
            pendingPrefsRef.current?.displayName ||
            user.displayName ||
            'Punjabi Learner',
          authProvider: 'password',
        });
        if (pendingPrefsRef.current) {
          const prefs = pendingPrefsRef.current;
          pendingPrefsRef.current = null;
          setProgress((prev) => ({
            ...prev,
            dialect: prefs.dialect,
            scaffolding: prefs.scaffolding,
            learningGoal: prefs.learningGoal,
            onboardingCompleted: true,
          }));
        }
        setNeedsPersonalization(false);
        setAuthReady(true);
        return;
      }

      try {
        const profile = await syncPrivateAccount(
          user,
          pendingPrefsRef.current?.displayName
        );
        setCloudProfile(profile);

        const cloudData = await loadCloudProgress(user);
        if (cloudData) {
          if (cloudData.isNewUser) {
            if (pendingPrefsRef.current) {
              const prefs = pendingPrefsRef.current;
              pendingPrefsRef.current = null;
              setProgress((prev) => {
                const merged: UserProgressState = {
                  ...prev,
                  dialect: prefs.dialect,
                  scaffolding: prefs.scaffolding,
                  learningGoal: prefs.learningGoal,
                  onboardingCompleted: true,
                };
                void saveCloudProgress(user, merged)
                  .then(() => syncLeaderboardEntry(user, profile.displayName, merged))
                  .catch((err) => {
                    setCloudError(
                      formatSafeUserError(
                        err,
                        'Unable to save your progress to the cloud right now.'
                      )
                    );
                  });
                return merged;
              });
              cloudHydratedRef.current = true;
              setNeedsPersonalization(false);
            } else {
              setNeedsPersonalization(true);
              cloudHydratedRef.current = true;
            }
          } else {
            setProgress(cloudData.progress);
            cloudHydratedRef.current = true;
            setNeedsPersonalization(false);
          }
        }
      } catch (err) {
        setCloudError(
          formatSafeUserError(
            err,
            'Unable to sync your profile from the cloud right now. Your local progress stays safe.'
          )
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Sync progress mutations & public leaderboard entry to Firestore once hydrated & verified
  useEffect(() => {
    if (
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !cloudHydratedRef.current ||
      !progress.onboardingCompleted
    ) {
      return;
    }

    const timer = window.setTimeout(() => {
      void saveCloudProgress(firebaseUser, progress)
        .then(() =>
          syncLeaderboardEntry(
            firebaseUser,
            cloudProfile?.displayName ?? firebaseUser.displayName,
            progress
          )
        )
        .catch((err) => {
          setCloudError(
            formatSafeUserError(
              err,
              'Cloud sync failed temporarily. Your local progress remains saved.'
            )
          );
        });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [firebaseUser, cloudProfile?.displayName, progress]);

  const dueIds = useMemo(
    () => getDuePhraseIds(progress.fsrsCards),
    [progress.fsrsCards]
  );

  const allLessons = useMemo(() => UNITS.flatMap((u) => u.lessons), []);
  const unit1Lessons = useMemo(
    () => UNITS.find((u) => u.id === 'unit-1')?.lessons ?? UNITS[0].lessons,
    []
  );
  const isGuest = !firebaseUser;
  const accessibleLessons = isGuest ? unit1Lessons : allLessons;
  const nextLesson =
    accessibleLessons.find((l) => !progress.completedLessons.includes(l.id)) ??
    accessibleLessons[0];
  const guestLockedOut =
    isGuest && unit1Lessons.every((l) => progress.completedLessons.includes(l.id));

  const lessonDoneToday = progress.lastLessonDate === currentDateKey;
  const wordDoneToday = progress.lastWordCheckInDate === currentDateKey;
  const reviewDoneToday =
    dueIds.length === 0 &&
    (progress.lastReviewDate === currentDateKey || lessonDoneToday);
  const allTodayDone = lessonDoneToday && wordDoneToday && reviewDoneToday;

  // Show Finish Screen automatically once per day when all 3 today tasks complete
  useEffect(() => {
    if (
      !activeLesson &&
      allTodayDone &&
      shownFinishDateKeyRef.current !== currentDateKey &&
      (guestEntered || Boolean(firebaseUser))
    ) {
      shownFinishDateKeyRef.current = currentDateKey;
      setShowTodayFinishModal(true);
    }
  }, [activeLesson, allTodayDone, currentDateKey, guestEntered, firebaseUser]);

  const handleChangeDialect = (dialect: Dialect) => {
    setProgress((prev) => ({ ...prev, dialect }));
  };

  const handleChangeScaffolding = (scaffolding: ScaffoldingStage) => {
    setProgress((prev) => ({ ...prev, scaffolding }));
  };

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    setConfirmReset(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenLeaderboard = () => {
    setFunSubTab('ranks');
    handleSelectTab('fun');
  };

  const handleStartLesson = (lesson: Lesson) => {
    if (isGuest && lesson.unitId !== 'unit-1') {
      setShowAuthModalView(true);
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    setActiveLesson(lesson);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleCompleteLesson = (results: {
    lessonId: string;
    missedPhraseIds: string[];
    correctCount: number;
    totalCount: number;
    earnedMohars: number;
  }) => {
    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const yesterdayKey = getYesterdayLocalDateKey(now);
    let freezeNotification: string | null = null;

    setProgress((prev) => {
      const completedLessons = prev.completedLessons.includes(results.lessonId)
        ? prev.completedLessons
        : [...prev.completedLessons, results.lessonId];

      const prevCrowns = prev.lessonCrowns[results.lessonId] ?? 0;
      const lessonCrowns = {
        ...prev.lessonCrowns,
        [results.lessonId]: prevCrowns + 1,
      };

      const unlockedStickers = [...prev.unlockedStickers];
      let unitAlreadyStickeredBonus = 0;
      for (const unit of UNITS) {
        const allDone = unit.lessons.every((l) => completedLessons.includes(l.id));
        if (allDone && !unlockedStickers.includes(unit.sticker.id)) {
          unlockedStickers.push(unit.sticker.id);
        } else if (
          allDone &&
          unit.lessons.some((l) => l.id === results.lessonId) &&
          prevCrowns === 0 &&
          unlockedStickers.includes(unit.sticker.id)
        ) {
          // Learner already unlocked this sticker early with Mohars; award +25 Mohar bonus on first unit finish
          unitAlreadyStickeredBonus += 25;
        }
      }

      const { next: streakUpdated, freezeUsedCount } = applyDailyActivityToProgress(
        prev,
        'lesson',
        todayKey,
        yesterdayKey
      );
      if (freezeUsedCount > 0) {
        freezeNotification = `Chai Streak Freeze protected your ${streakUpdated.streakDays}d streak!`;
      }

      const updatedFsrs = enrollLessonPhrasesInFsrs(
        prev.fsrsCards,
        results.lessonId,
        results.missedPhraseIds
      );

      return {
        ...streakUpdated,
        mohars: prev.mohars + results.earnedMohars + unitAlreadyStickeredBonus,
        completedLessons,
        lessonCrowns,
        unlockedStickers,
        fsrsCards: updatedFsrs,
        totalExercisesSolved: prev.totalExercisesSolved + results.correctCount,
      };
    });

    if (freezeNotification) {
      showToast(freezeNotification);
    }
  };

  const handleRateCard = (phraseId: string, grade: Grade) => {
    const now = new Date();
    const todayKey = getLocalDateKey(now);
    const yesterdayKey = getYesterdayLocalDateKey(now);

    setProgress((prev) => {
      const { next: streakUpdated } = applyDailyActivityToProgress(
        prev,
        'review',
        todayKey,
        yesterdayKey
      );
      return {
        ...streakUpdated,
        mohars: prev.mohars + (grade === Rating.Again ? 2 : 5),
        fsrsCards: schedulePhraseReview(prev.fsrsCards, phraseId, grade),
      };
    });
  };

  const handleTrackPhrase = (phraseId: string) => {
    setProgress((prev) => ({
      ...prev,
      fsrsCards: schedulePhraseReview(prev.fsrsCards, phraseId, Rating.Again),
    }));
  };

  const handleCheckInDailyWord = (dateKey: string) => {
    const now = new Date();
    const todayKey = dateKey || getLocalDateKey(now);
    const yesterdayKey = getYesterdayLocalDateKey(now);
    let freezeNotification: string | null = null;

    setProgress((prev) => {
      if (prev.lastWordCheckInDate === todayKey) return prev;
      const { next: streakUpdated, freezeUsedCount } = applyDailyActivityToProgress(
        prev,
        'word',
        todayKey,
        yesterdayKey
      );
      if (freezeUsedCount > 0) {
        freezeNotification = `Chai Streak Freeze saved your ${streakUpdated.streakDays}d streak!`;
      }
      return {
        ...streakUpdated,
        mohars: prev.mohars + 5,
      };
    });

    if (freezeNotification) {
      showToast(freezeNotification);
    }
  };

  const handleEarnMohars = (amount: number) => {
    const safeAmount = Number.isFinite(amount)
      ? Math.min(100, Math.max(0, Math.round(amount)))
      : 0;
    if (safeAmount <= 0) return;
    setProgress((prev) => ({
      ...prev,
      mohars: Math.min(1000000, prev.mohars + safeAmount),
    }));
  };

  const handleBuyStreakFreeze = () => {
    let bought = false;
    setProgress((prev) => {
      if (
        prev.mohars < STREAK_FREEZE_COST ||
        prev.streakFreezes >= MAX_STREAK_FREEZES
      ) {
        return prev;
      }
      bought = true;
      return {
        ...prev,
        mohars: prev.mohars - STREAK_FREEZE_COST,
        streakFreezes: prev.streakFreezes + 1,
      };
    });
    if (bought) {
      showToast(`Chai Streak Freeze added! (${STREAK_FREEZE_COST} Mohars)`);
    }
  };

  const handleUnlockStickerWithMohars = (stickerId: string): boolean => {
    if (
      progress.unlockedStickers.includes(stickerId) ||
      progress.mohars < STICKER_UNLOCK_COST
    ) {
      return false;
    }
    setProgress((prev) => {
      if (
        prev.unlockedStickers.includes(stickerId) ||
        prev.mohars < STICKER_UNLOCK_COST
      ) {
        return prev;
      }
      return {
        ...prev,
        mohars: prev.mohars - STICKER_UNLOCK_COST,
        unlockedStickers: [...prev.unlockedStickers, stickerId],
      };
    });
    showToast(`Truck-Art sticker unlocked for ${STICKER_UNLOCK_COST} Mohars!`);
    return true;
  };

  const handleResetProgress = () => {
    const fresh = {
      ...progressRepository.reset(),
      onboardingCompleted: true,
    };
    shownFinishDateKeyRef.current = null;
    setProgress(fresh);
    setConfirmReset(false);
    setActiveLesson(null);
    handleSelectTab('path');
  };

  const handleCompletePersonalization = async (prefs: OnboardingPreferences) => {
    const nextProgress: UserProgressState = {
      ...progress,
      dialect: prefs.dialect,
      scaffolding: prefs.scaffolding,
      learningGoal: prefs.learningGoal,
      onboardingCompleted: true,
    };

    if (firebaseUser && firebaseUser.emailVerified) {
      const updatedProfile = await syncPrivateAccount(firebaseUser, prefs.displayName);
      setCloudProfile(updatedProfile);
      await saveCloudProgress(firebaseUser, nextProgress);
      await syncLeaderboardEntry(firebaseUser, updatedProfile.displayName, nextProgress);
    }

    setProgress(nextProgress);
    setNeedsPersonalization(false);
    setShowAuthModalView(false);
  };

  const handleContinueAsGuest = (prefs: OnboardingPreferences) => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(GUEST_SESSION_KEY, '1');
    }
    setGuestEntered(true);
    setShowAuthModalView(false);
    setProgress((prev) => ({
      ...prev,
      dialect: prefs.dialect,
      scaffolding: prefs.scaffolding,
      learningGoal: prefs.learningGoal,
      onboardingCompleted: true,
    }));
  };

  const handleSignOut = async () => {
    cloudHydratedRef.current = false;
    pendingPrefsRef.current = null;
    await signOut(auth);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(GUEST_SESSION_KEY);
    }
    setProgress(progressRepository.reset());
    setCloudProfile(null);
    setNeedsPersonalization(false);
    lastLafzPopupKeyRef.current = null;
    shownFinishDateKeyRef.current = null;
    setShowMobileLafzPopup(false);
    setShowTodayFinishModal(false);
    setShowSettingsModal(false);
    stopPunjabiAccentAudio();
    setGuestEntered(false);
    setActiveLesson(null);
    setVerifyNotice(null);
    setCloudError(null);
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
      setVerifyNotice(
        `Verification email sent to ${maskEmail(firebaseUser.email)}. Check your inbox and click "I’ve Verified".`
      );
    } catch {
      setVerifyNotice(
        'Verification email was recently sent—please check your inbox or spam folder.'
      );
    }
  };

  const handleCheckVerification = async () => {
    if (!firebaseUser) return;
    await firebaseUser.reload();
    const refreshed = auth.currentUser;
    if (refreshed?.emailVerified) {
      setVerifyNotice(null);
      const profile = await syncPrivateAccount(refreshed);
      setCloudProfile(profile);
      const verifiedProgress = {
        ...progress,
        onboardingCompleted: true,
      };
      await saveCloudProgress(refreshed, verifiedProgress);
      await syncLeaderboardEntry(refreshed, profile.displayName, verifiedProgress);
      cloudHydratedRef.current = true;
      setFirebaseUser(refreshed);
    } else {
      setVerifyNotice(
        'Email is not verified yet. Open the verification link in your inbox, then tap Refresh again.'
      );
    }
  };

  const activeUnit = activeLesson
    ? UNITS.find((u) => u.id === activeLesson.unitId)
    : undefined;
  const willUnlockSticker = Boolean(
    activeUnit &&
      activeLesson &&
      !progress.unlockedStickers.includes(activeUnit.sticker.id) &&
      activeUnit.lessons.every(
        (l) => l.id === activeLesson.id || progress.completedLessons.includes(l.id)
      )
  );

  const shouldShowOnboarding =
    authReady &&
    (needsPersonalization ||
      showAuthModalView ||
      (!firebaseUser && !guestEntered));

  const activeSessionIdentity =
    !authReady || shouldShowOnboarding
      ? null
      : firebaseUser
        ? `user:${firebaseUser.uid}`
        : guestEntered
          ? 'guest'
          : null;

  // Show Aaj da Lafz popup on mobile devices upon app open, login (guest/email/Google), and each new local day
  useEffect(() => {
    if (!isMobileViewport || !activeSessionIdentity) {
      setShowMobileLafzPopup(false);
      return;
    }

    const triggerKey = `${activeSessionIdentity}:${currentDateKey}`;
    if (lastLafzPopupKeyRef.current !== triggerKey) {
      lastLafzPopupKeyRef.current = triggerKey;
      setShowMobileLafzPopup(true);
    }
  }, [isMobileViewport, activeSessionIdentity, currentDateKey]);

  return (
    <MotionConfig reducedMotion={calmMode ? 'always' : 'user'}>
      <div
        className={`min-h-screen flex flex-col text-[#1C1917] ${
          shouldShowOnboarding ? 'bg-[#161024]' : ''
        } ${calmMode ? 'calm-mode' : ''}`}
      >
        {shouldShowOnboarding ? (
          <DuskLandingScene calmMode={calmMode} />
        ) : (
          <MarginFireflies calmMode={calmMode} />
        )}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-xl focus:bg-[#1C1917] focus:text-white focus:px-4 focus:py-2.5 focus:text-sm focus:font-extrabold"
        >
          Skip to main content
        </a>
        {!authReady ? (
          <div className="relative z-10 min-h-screen flex items-center justify-center p-6">
            <div className="tactile-card rounded-3xl px-8 py-6 bg-[#FFFFFF] text-center space-y-2">
              <p dir="rtl" lang="pa-Arab" className="nastaliq-compact text-2xl text-[#BE185D]">
                جی آیاں نُوں
              </p>
              <p className="text-sm font-extrabold text-[#1C1917]">
                Warming up the chaah kettle...
              </p>
            </div>
          </div>
        ) : shouldShowOnboarding ? (
          <Suspense fallback={<ViewFallback />}>
            <OnboardingAuthPage
              mode={needsPersonalization ? 'personalize' : 'auth'}
              currentUser={firebaseUser}
              initialDialect={progress.dialect}
              initialScaffolding={progress.onboardingCompleted ? progress.scaffolding : 1}
              hasSavedChoice={progress.onboardingCompleted}
              canDismiss={guestEntered && !needsPersonalization}
              calmMode={calmMode}
              soundMuted={soundMuted}
              onToggleCalmMode={handleToggleCalmMode}
              onSelectScaffolding={
                progress.onboardingCompleted ? handleChangeScaffolding : undefined
              }
              onDismiss={() => setShowAuthModalView(false)}
              onCompletePersonalization={handleCompletePersonalization}
              onContinueAsGuest={handleContinueAsGuest}
              onEmailAuthCreated={(_user, prefs) => {
                pendingPrefsRef.current = prefs;
              }}
            />
          </Suspense>
        ) : (
          <>
            {!activeLesson && (
              <TopHud
                activeTab={activeTab}
                onSelectTab={handleSelectTab}
                streakDays={progress.streakDays}
                mohars={progress.mohars}
                dueCount={dueIds.length}
                onOpenLeaderboard={handleOpenLeaderboard}
                onOpenSettings={() => setShowSettingsModal(true)}
                isSignedIn={Boolean(firebaseUser)}
                userDisplayName={
                  cloudProfile?.displayName ?? firebaseUser?.displayName ?? null
                }
                onOpenAuth={() => setShowAuthModalView(true)}
                onSignOut={handleSignOut}
                soundMuted={soundMuted}
                calmMode={calmMode}
                onToggleSoundMuted={handleToggleSoundMuted}
              />
            )}

              <main
                id="main-content"
                tabIndex={-1}
                className="flex-1 w-full max-w-5xl mx-auto px-3 sm:px-6 py-4 sm:py-6 focus:outline-none"
              >
                {firebaseUser && !firebaseUser.emailVerified && !activeLesson && (
                  <div
                    role="status"
                    className="mb-5 tactile-card rounded-2xl p-4 bg-[#FEF3C7] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 text-xs sm:text-sm font-bold text-[#1C1917]">
                      <MailCheck className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                      <div>
                        <p>
                          Verify <span className="font-black">{maskEmail(firebaseUser.email)}</span> to
                          enable cross-device cloud sync. Your local progress is safe meanwhile!
                        </p>
                        {verifyNotice && (
                          <p className="text-xs font-extrabold text-[#15803D] mt-1">
                            {verifyNotice}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleResendVerification}
                        className="tactile-tile rounded-xl bg-[#FFFFFF] px-3.5 min-h-[44px] text-xs font-extrabold text-[#1C1917]"
                      >
                        Resend Link
                      </button>
                      <button
                        type="button"
                        onClick={handleCheckVerification}
                        className="tactile-tile rounded-xl bg-[#16A34A] text-white px-3.5 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>I’ve Verified</span>
                      </button>
                    </div>
                  </div>
                )}

                {cloudError && !activeLesson && (
                  <div
                    role="alert"
                    className="mb-5 tactile-card rounded-2xl bg-[#FEE2E2] px-4 py-3 text-xs font-bold text-[#991B1B] flex items-center justify-between gap-3"
                  >
                    <span className="break-words">{cloudError}</span>
                    <button
                      type="button"
                      onClick={() => setCloudError(null)}
                      className="font-extrabold underline shrink-0 min-h-[44px] px-2 text-[#DC2626]"
                    >
                      Dismiss
                    </button>
                  </div>
                )}

                {statusToast && !activeLesson && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mb-5 tactile-card rounded-2xl bg-[#DCFCE7] px-4 py-3 text-xs sm:text-sm font-extrabold text-[#14532D] flex items-center gap-2"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0 text-[#16A34A]" aria-hidden="true" />
                    <span>{statusToast}</span>
                  </div>
                )}

                {activeLesson ? (
                  <Suspense fallback={<ViewFallback />}>
                    <ExerciseRunner
                      lesson={activeLesson}
                      unitSticker={activeUnit?.sticker}
                      willUnlockSticker={willUnlockSticker}
                      dialect={progress.dialect}
                      scaffolding={progress.scaffolding}
                      persona={persona}
                      soundMuted={soundMuted}
                      onToggleSoundMuted={handleToggleSoundMuted}
                      onChangePersona={setPersona}
                      onChangeScaffolding={handleChangeScaffolding}
                      onCompleteLesson={handleCompleteLesson}
                      onOpenSettings={() => setShowSettingsModal(true)}
                      onExit={() => setActiveLesson(null)}
                    />
                  </Suspense>
                ) : (
                  <div className="space-y-6">
                    {confirmReset && (
                      <div
                        role="alert"
                        className="tactile-card rounded-2xl p-4 bg-[#FEE2E2] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <p className="text-sm font-bold text-[#991B1B]">
                          Reset all lesson progress, Mohars, collectible stickers, and memory cards?
                        </p>
                        <div className="flex flex-wrap items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmReset(false)}
                            className="tactile-tile rounded-xl bg-[#FFFFFF] px-4 min-h-[44px] text-xs font-bold text-[#1C1917]"
                          >
                            Keep Progress
                          </button>
                          <button
                            type="button"
                            onClick={handleResetProgress}
                            className="tactile-tile rounded-xl bg-[#DC2626] px-4 min-h-[44px] text-xs font-bold text-white"
                          >
                            Confirm Reset
                          </button>
                        </div>
                      </div>
                    )}

                    {activeTab === 'path' && (
                      <>
                        <TodayOverviewCard
                          dialect={progress.dialect}
                          scaffolding={progress.scaffolding}
                          isGuest={isGuest}
                          userDisplayName={
                            cloudProfile?.displayName ?? firebaseUser?.displayName ?? null
                          }
                          completedLessonsCount={progress.completedLessons.length}
                          totalLessons={allLessons.length}
                          streakDays={progress.streakDays}
                          bestStreakDays={progress.bestStreakDays}
                          streakFreezes={progress.streakFreezes}
                          mohars={progress.mohars}
                          dueCount={dueIds.length}
                          lessonDoneToday={lessonDoneToday}
                          reviewDoneToday={reviewDoneToday}
                          wordDoneToday={wordDoneToday}
                          nextLesson={nextLesson}
                          guestLockedOut={guestLockedOut}
                          todayKey={currentDateKey}
                          soundMuted={soundMuted}
                          onStartNextLesson={() => handleStartLesson(nextLesson)}
                          onOpenReview={() => handleSelectTab('review')}
                          onCheckInWord={handleCheckInDailyWord}
                          onBuyStreakFreeze={handleBuyStreakFreeze}
                          onOpenFinishSummary={() => setShowTodayFinishModal(true)}
                          onRequireAuth={() => setShowAuthModalView(true)}
                        />

                        <HeritagePath
                          units={UNITS}
                          dialect={progress.dialect}
                          scaffolding={progress.scaffolding}
                          completedLessons={progress.completedLessons}
                          lessonCrowns={progress.lessonCrowns}
                          unlockedStickers={progress.unlockedStickers}
                          dueCount={dueIds.length}
                          mohars={progress.mohars}
                          streakDays={progress.streakDays}
                          wordCheckedInToday={wordDoneToday}
                          isGuest={isGuest}
                          soundMuted={soundMuted}
                          onRequireAuth={() => setShowAuthModalView(true)}
                          onStartLesson={handleStartLesson}
                          onOpenReview={() => handleSelectTab('review')}
                          onOpenScriptLab={() => handleSelectTab('script')}
                          onResetProgress={() => setConfirmReset(true)}
                          onCheckInWord={handleCheckInDailyWord}
                          onUnlockStickerWithMohars={handleUnlockStickerWithMohars}
                        />
                      </>
                    )}

                    <Suspense fallback={<ViewFallback />}>
                      {activeTab === 'review' && (
                        <ReviewDeck
                          dialect={progress.dialect}
                          scaffolding={progress.scaffolding}
                          fsrsCards={progress.fsrsCards}
                          dueIds={dueIds}
                          soundMuted={soundMuted}
                          onRateCard={handleRateCard}
                          onStartQuickBrowse={handleTrackPhrase}
                        />
                      )}

                      {activeTab === 'script' && (
                        <ScriptLab
                          scaffolding={progress.scaffolding}
                          soundMuted={soundMuted}
                        />
                      )}

                      {activeTab === 'fun' && (
                        <FunHub
                          activeSubTab={funSubTab}
                          onSelectSubTab={setFunSubTab}
                          dialect={progress.dialect}
                          scaffolding={progress.scaffolding}
                          persona={persona}
                          soundMuted={soundMuted}
                          onChangePersona={setPersona}
                          onEarnMohars={handleEarnMohars}
                          onAddPhraseToDeck={handleTrackPhrase}
                          currentUserUid={firebaseUser?.uid ?? null}
                          currentUserVerified={Boolean(firebaseUser?.emailVerified)}
                          currentDisplayName={
                            cloudProfile?.displayName ?? firebaseUser?.displayName ?? null
                          }
                          mohars={progress.mohars}
                          streakDays={progress.streakDays}
                          unlockedStickers={progress.unlockedStickers}
                          onUnlockStickerWithMohars={handleUnlockStickerWithMohars}
                          onOpenAuth={() => setShowAuthModalView(true)}
                          onJumpToLessons={() => handleSelectTab('path')}
                        />
                      )}
                    </Suspense>
                  </div>
                )}
              </main>

              {!activeLesson && (
                <div className="w-full px-3 sm:px-6 pb-24 md:pb-12 mt-6">
                  <footer className="max-w-5xl mx-auto tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB]">
                    <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
                    <div className="py-4 px-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-extrabold text-[#1C1917]">
                      <span className="inline-flex items-center gap-2">
                        <span
                          dir="rtl"
                          lang="pa-Arab"
                          className="nastaliq-compact text-base font-bold text-[#1C1917] overflow-visible"
                        >
                          جُگنو
                        </span>
                        <span>Jugnu · Pakistani Punjabi (Majhi &amp; Pothohari)</span>
                      </span>
                      <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-base text-[#0F766E]">
                        رَبّ راکھا، فیر مِلاں گے
                      </span>
                    </div>
                  </footer>
                </div>
              )}

              <SettingsModal
                isOpen={showSettingsModal}
                dialect={progress.dialect}
                scaffolding={progress.scaffolding}
                soundMuted={soundMuted}
                calmMode={calmMode}
                mohars={progress.mohars}
                streakFreezes={progress.streakFreezes}
                bestStreakDays={progress.bestStreakDays}
                onChangeDialect={handleChangeDialect}
                onChangeScaffolding={handleChangeScaffolding}
                onToggleSoundMuted={handleToggleSoundMuted}
                onToggleCalmMode={handleToggleCalmMode}
                onBuyStreakFreeze={handleBuyStreakFreeze}
                onRequestReset={() => setConfirmReset(true)}
                onClose={() => setShowSettingsModal(false)}
              />

              <TodayFinishModal
                isOpen={showTodayFinishModal}
                dialect={progress.dialect}
                scaffolding={progress.scaffolding}
                streakDays={progress.streakDays}
                mohars={progress.mohars}
                completedLessonsCount={progress.completedLessons.length}
                totalLessons={allLessons.length}
                nextLesson={nextLesson}
                soundMuted={soundMuted}
                onClose={() => setShowTodayFinishModal(false)}
              />

              <AajDaLafzMobileModal
                isOpen={showMobileLafzPopup && isMobileViewport && !shouldShowOnboarding}
                dialect={progress.dialect}
                scaffolding={progress.scaffolding}
                streakDays={progress.streakDays}
                checkedInToday={wordDoneToday}
                soundMuted={soundMuted}
                onCheckInWord={handleCheckInDailyWord}
                onClose={() => setShowMobileLafzPopup(false)}
              />
            </>
          )}
      </div>
    </MotionConfig>
  );
}
