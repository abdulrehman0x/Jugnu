import React, { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Coins,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Dialect, Lesson, ScaffoldingStage } from '../../types/learning';
import {
  getWordOfTheDay,
  hasWordAudioRecording,
  playPunjabiAccentAudio,
} from '../../lib/aajDaLafzService';
import { playSoftDholCompletion, playSoftTapFeedback } from '../../lib/soundEffects';
import { MAX_STREAK_FREEZES, STREAK_FREEZE_COST } from '../../lib/fsrsRepository';

interface TodayOverviewCardProps {
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  isGuest: boolean;
  userDisplayName: string | null;
  completedLessonsCount: number;
  totalLessons: number;
  streakDays: number;
  bestStreakDays: number;
  streakFreezes: number;
  mohars: number;
  dueCount: number;
  lessonDoneToday: boolean;
  reviewDoneToday: boolean;
  wordDoneToday: boolean;
  nextLesson: Lesson;
  guestLockedOut: boolean;
  todayKey: string;
  soundMuted: boolean;
  onStartNextLesson: () => void;
  onOpenReview: () => void;
  onCheckInWord: (dateKey: string) => void;
  onBuyStreakFreeze: () => void;
  onOpenFinishSummary: () => void;
  onRequireAuth: () => void;
}

export const TodayOverviewCard: React.FC<TodayOverviewCardProps> = ({
  dialect,
  scaffolding,
  isGuest,
  userDisplayName,
  completedLessonsCount,
  totalLessons,
  streakDays,
  bestStreakDays,
  streakFreezes,
  mohars,
  dueCount,
  lessonDoneToday,
  reviewDoneToday,
  wordDoneToday,
  nextLesson,
  guestLockedOut,
  todayKey,
  soundMuted,
  onStartNextLesson,
  onOpenReview,
  onCheckInWord,
  onBuyStreakFreeze,
  onOpenFinishSummary,
  onRequireAuth,
}) => {
  const [audioPlaying, setAudioPlaying] = useState(false);
  const { entry } = getWordOfTheDay(new Date());
  const hasWordRecording = hasWordAudioRecording(entry.id, 'word', dialect);

  const tasksDone =
    (lessonDoneToday ? 1 : 0) + (reviewDoneToday ? 1 : 0) + (wordDoneToday ? 1 : 0);
  const allDoneToday = tasksDone === 3;
  const isBrandNewLearner =
    completedLessonsCount === 0 && streakDays === 0 && mohars === 0 && dueCount === 0;

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const progressFraction = tasksDone / 3;
  const dashOffset = circumference * (1 - progressFraction);

  const handlePlayTodayWord = () => {
    if (!hasWordRecording) return;
    playSoftTapFeedback('tap', soundMuted);
    playPunjabiAccentAudio(entry, {
      mode: 'word',
      dialect,
      onStart: () => setAudioPlaying(true),
      onEnd: () => setAudioPlaying(false),
      onError: () => setAudioPlaying(false),
    });
  };

  const handleQuickWordCheckIn = () => {
    if (wordDoneToday) return;
    onCheckInWord(todayKey);
    playSoftDholCompletion(soundMuted);
  };

  const firstName = userDisplayName ? userDisplayName.split(' ')[0] : null;
  const canBuyFreeze = mohars >= STREAK_FREEZE_COST && streakFreezes < MAX_STREAK_FREEZES;

  const renderPrimaryCta = () => {
    if (guestLockedOut) {
      return (
        <button
          type="button"
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            onRequireAuth();
          }}
          className="tactile-btn w-full sm:w-auto rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white min-h-[48px] px-6 py-3 text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Sign In Free to Unlock Unit 2+</span>
        </button>
      );
    }

    if (allDoneToday) {
      return (
        <button
          type="button"
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            onOpenFinishSummary();
          }}
          className="tactile-btn w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white min-h-[48px] px-6 py-3 text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>View Today’s Finish Screen</span>
        </button>
      );
    }

    if (completedLessonsCount === 0) {
      return (
        <button
          type="button"
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            onStartNextLesson();
          }}
          className="tactile-btn w-full sm:w-auto rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white min-h-[48px] px-6 py-3 text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <span>Say your first Punjabi line</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      );
    }

    if (!lessonDoneToday) {
      return (
        <button
          type="button"
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            onStartNextLesson();
          }}
          className="tactile-btn w-full sm:w-auto rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white min-h-[48px] px-6 py-3 text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <span>Continue: {nextLesson.title}</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      );
    }

    if (!reviewDoneToday) {
      return (
        <button
          type="button"
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            onOpenReview();
          }}
          className="tactile-btn w-full sm:w-auto rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white min-h-[48px] px-6 py-3 text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <span>{dueCount > 0 ? `Review ${dueCount} Memory Cards` : 'Open Memory Cards'}</span>
          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={handleQuickWordCheckIn}
        className="tactile-btn w-full sm:w-auto rounded-xl bg-[#DB2777] hover:bg-[#BE185D] text-white min-h-[48px] px-6 py-3 text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap"
      >
        <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Check in Today’s Word ({entry.roman})</span>
      </button>
    );
  };

  return (
    <section
      aria-label="Today's Punjabi plan"
      className="tactile-card rounded-3xl bg-[#FFFBEB] overflow-hidden"
    >
      <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
      <div className="p-4 sm:p-6 space-y-5">
        {/* Top Row: Welcome + Progress Ring + Primary CTA */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 84 84" className="w-20 h-20 -rotate-90" aria-hidden="true">
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke="#FDE68A"
                  strokeWidth="7"
                />
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke={allDoneToday ? '#16A34A' : '#EA580C'}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-base font-black tabular-nums text-[#1C1917] leading-none">
                  {tasksDone}/3
                </span>
                <span className="text-xs font-bold text-[#57534E] mt-0.5">Today</span>
              </div>
            </div>

            <div className="space-y-1 min-w-0">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                {totalLessons} lessons to speak and read Pakistani Punjabi
              </p>
              <h1 className="text-xl sm:text-2xl font-black text-[#1C1917] tracking-tight">
                {isBrandNewLearner
                  ? 'Jee aayaan nu! Ready to speak your first Punjabi line?'
                  : allDoneToday
                    ? 'Shabash! Today’s 3-step chaah session is complete.'
                    : firstName
                      ? `Assalam-o-Alaikum, ${firstName}! Today’s Punjabi checklist`
                      : 'Assalam-o-Alaikum! Today’s Punjabi checklist'}
              </h1>
              <p className="text-xs sm:text-sm font-medium text-[#57534E]">
                {isBrandNewLearner
                  ? isGuest
                    ? 'Start as our guest at 0 Mohars and 0 streak—complete Lesson 1.1 or Word of the Day to earn your first rewards.'
                    : 'Your clean slate is ready—say your first line to light up your Chai Streak and earn your first Mohars.'
                  : `${completedLessonsCount}/${totalLessons} lessons complete · Best streak ${bestStreakDays}d · ${streakFreezes} streak ${streakFreezes === 1 ? 'freeze' : 'freezes'} ready.`}
              </p>
            </div>
          </div>

          <div className="shrink-0">{renderPrimaryCta()}</div>
        </div>

        {/* 3 Clean Today Subcards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {/* Task 1: Lesson */}
          <div
            className={`rounded-2xl border-2 border-[#1C1917]/20 p-3.5 flex flex-col justify-between gap-2.5 ${
              lessonDoneToday ? 'bg-[#DCFCE7]' : 'bg-[#FFFFFF]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#EA580C]">
                <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>1. Today’s Lesson</span>
              </span>
              {lessonDoneToday ? (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#15803D]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Done</span>
                </span>
              ) : (
                <span className="text-xs font-bold text-[#57534E] tabular-nums">
                  +{nextLesson.rewardMohars} Mohars
                </span>
              )}
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1C1917] truncate">{nextLesson.title}</p>
              <p className="text-xs font-medium text-[#57534E] truncate">{nextLesson.landmark}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                if (guestLockedOut) {
                  onRequireAuth();
                } else {
                  onStartNextLesson();
                }
              }}
              className="tactile-tile min-h-[44px] rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] px-3 py-1.5 text-xs font-extrabold text-[#1C1917] text-center"
            >
              {guestLockedOut
                ? 'Sign In for Unit 2+'
                : lessonDoneToday
                  ? 'Practice Another Lesson'
                  : 'Open Lesson'}
            </button>
          </div>

          {/* Task 2: Reviews */}
          <div
            className={`rounded-2xl border-2 border-[#1C1917]/20 p-3.5 flex flex-col justify-between gap-2.5 ${
              reviewDoneToday ? 'bg-[#DCFCE7]' : 'bg-[#FFFFFF]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F766E]">
                <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>2. Memory Cards</span>
              </span>
              <span className="text-xs font-extrabold tabular-nums text-[#0F766E]">
                {dueCount} due
              </span>
            </div>
            <div>
              <p className="text-sm font-extrabold text-[#1C1917]">
                {reviewDoneToday
                  ? 'Today’s reviews done'
                  : dueCount > 0
                    ? `${dueCount} phrase${dueCount === 1 ? '' : 's'} ready`
                    : '0 cards due yet'}
              </p>
              <p className="text-xs font-medium text-[#44403C]">
                {dueCount > 0
                  ? 'Practice your memory cards to earn Mohars'
                  : 'Finish a lesson or browse phrases in Memory Cards'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                onOpenReview();
              }}
              className="tactile-tile min-h-[44px] rounded-xl bg-[#CCFBF1] hover:bg-[#99F6E4] px-3 py-1.5 text-xs font-extrabold text-[#0F766E] text-center"
            >
              {dueCount > 0 ? `Review (${dueCount})` : 'Open Memory Cards'}
            </button>
          </div>

          {/* Task 3: Word of the Day */}
          <div
            className={`rounded-2xl border-2 border-[#1C1917]/20 p-3.5 flex flex-col justify-between gap-2.5 overflow-visible ${
              wordDoneToday ? 'bg-[#DCFCE7]' : 'bg-[#FFFFFF]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#BE185D]">
                <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>3. Word of the Day</span>
              </span>
              {wordDoneToday && (
                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-[#15803D]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>+5 Mohars</span>
                </span>
              )}
            </div>
            <div className="flex items-baseline justify-between gap-2 overflow-visible">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#1C1917] truncate">
                  {entry.roman} · <span className="font-semibold text-[#57534E]">{entry.english}</span>
                </p>
                {!hasWordRecording && (
                  <p className="text-xs font-mono font-bold text-[#44403C]">
                    /{entry.phonetic}/
                  </p>
                )}
              </div>
              <span
                dir="rtl"
                lang="pa-Arab"
                className="nastaliq-compact text-lg text-[#1C1917] shrink-0"
              >
                {scaffolding === 1 ? entry.shahmukhiVoweled : entry.shahmukhiPlain}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {hasWordRecording && (
                <button
                  type="button"
                  onClick={handlePlayTodayWord}
                  aria-label={`Play Punjabi pronunciation for ${entry.roman}`}
                  className="tactile-tile min-h-[44px] px-3 rounded-xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-xs font-extrabold text-[#0F766E] inline-flex items-center gap-1.5 shrink-0"
                >
                  <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{audioPlaying ? 'Playing' : 'Hear'}</span>
                </button>
              )}
              <button
                type="button"
                disabled={wordDoneToday}
                onClick={handleQuickWordCheckIn}
                className={`tactile-tile flex-1 min-h-[44px] px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 ${
                  wordDoneToday
                    ? 'bg-[#16A34A] text-white cursor-default'
                    : 'bg-[#FCE7F3] hover:bg-[#FBCFE8] text-[#BE185D]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{wordDoneToday ? 'Checked In' : 'Used It!'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Mohar Streak Protection Strip */}
        <div className="pt-2.5 border-t border-[#1C1917]/15 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#57534E]">
            <ShieldCheck className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            <span>
              A missed day never erases lessons or Mohars. Chai Freezes protect your streak ({streakFreezes}/{MAX_STREAK_FREEZES} active).
            </span>
          </span>
          {streakFreezes < MAX_STREAK_FREEZES && (
            <button
              type="button"
              disabled={!canBuyFreeze}
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                onBuyStreakFreeze();
              }}
              className="tactile-tile min-h-[44px] px-3 rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] disabled:opacity-55 text-xs font-extrabold text-[#1C1917] inline-flex items-center gap-1.5 shrink-0"
            >
              <Coins className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
              <span>
                {canBuyFreeze
                  ? `Get Streak Freeze (${STREAK_FREEZE_COST} Mohars)`
                  : `Freeze costs ${STREAK_FREEZE_COST} Mohars`}
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
};
