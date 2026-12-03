import React, { useEffect, useState } from 'react';
import {
  Award,
  Coins,
  Crown,
  Flame,
  Lock,
  Medal,
  Sparkles,
  Trophy,
  UserCircle2,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import {
  LeaderboardEntry,
  subscribeTopMoharsLeaderboard,
  subscribeTopStreakLeaderboard,
  subscribeUserLeaderboardEntry,
} from '../../lib/leaderboardService';
import { playSoftTapFeedback } from '../../lib/soundEffects';
import { ScaffoldingStage } from '../../types/learning';
import { NastaliqText } from '../shahmukhi/NastaliqText';
import { COURSE_LEVELS } from '../../data/curriculum';
import firebaseConfig from '../../../firebase-applet-config.json';

function getStageShortLabel(goal: string): string {
  return COURSE_LEVELS.find((l) => l.id === goal)?.shortLabel ?? 'Basics';
}

type LeaderboardMode = 'mohars' | 'streak';

interface MoharLeaderboardProps {
  currentUserUid: string | null;
  currentUserVerified: boolean;
  currentDisplayName: string | null;
  localMohars: number;
  localStreakDays: number;
  scaffolding: ScaffoldingStage;
  soundMuted?: boolean;
  onOpenAuth: () => void;
  onJumpToLessons: () => void;
}

function getFriendlyLeaderboardError(err: Error | null): {
  message: string;
  quotaUrl?: string;
} | null {
  if (!err) return null;
  const raw = err.message || '';
  if (raw.includes('Quota exceeded')) {
    if (raw.includes('Free daily read units')) {
      return {
        message:
          'Daily free Firestore read quota has been reached for today. It resets tomorrow, or you can upgrade the project tier.',
        quotaUrl: `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`,
      };
    }
    return {
      message:
        'Firestore usage quota exceeded for today. Your local Mohars and streak remain safe, and the board will reset tomorrow.',
    };
  }
  return {
    message: 'Unable to load the live global leaderboard right now. Please try again shortly.',
  };
}

const RANK_BADGE_STYLES: Record<number, string> = {
  1: 'bg-[#F59E0B] text-[#1C1917] border-[#1C1917]',
  2: 'bg-[#E5E7EB] text-[#1C1917] border-[#1C1917]',
  3: 'bg-[#FED7AA] text-[#1C1917] border-[#1C1917]',
};

const BoardPanel: React.FC<{
  title: string;
  subtitle: string;
  mode: LeaderboardMode;
  entries: LeaderboardEntry[];
  loading: boolean;
  currentUserUid: string | null;
}> = ({ title, subtitle, mode, entries, loading, currentUserUid }) => {
  const isMohars = mode === 'mohars';

  return (
    <section
      aria-label={title}
      className="tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF] flex flex-col"
    >
      <div className="px-4 sm:px-5 py-3.5 border-b-2 border-[#1C1917] flex items-center justify-between gap-3 bg-[#FFFBEB]">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-9 h-9 rounded-xl border-2 border-[#1C1917] flex items-center justify-center shrink-0 ${
              isMohars ? 'bg-[#F59E0B] text-[#1C1917]' : 'bg-[#EA580C] text-white'
            }`}
          >
            {isMohars ? (
              <Coins className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Flame className="w-4 h-4" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-black text-[#1C1917] truncate">
              {title}
            </h3>
            <p className="text-xs font-bold text-[#57534E] truncate">
              {subtitle}
            </p>
          </div>
        </div>
        <span className="text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-lg border-2 border-[#1C1917] bg-[#FFFFFF] text-[#1C1917] shrink-0">
          Top 10
        </span>
      </div>

      <div className="p-3 sm:p-4 flex-1">
        {loading ? (
          <div className="space-y-2.5 py-2" aria-live="polite">
            {[1, 2, 3, 4].map((row) => (
              <div
                key={row}
                className="h-14 rounded-2xl border-2 border-[#1C1917]/15 bg-[#FEF3C7]/45 animate-pulse"
              />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="rounded-2xl border-2 border-dashed border-[#1C1917]/30 bg-[#FFFBEB] p-6 text-center space-y-2">
            <Trophy className="w-8 h-8 text-[#D97706] mx-auto" aria-hidden="true" />
            <p className="text-sm font-black text-[#1C1917]">
              Takht khali ae — Claim #1!
            </p>
            <p className="text-xs font-semibold text-[#57534E]">
              Verified learners who earn Mohars or build a Chai Streak will appear here live.
            </p>
          </div>
        ) : (
          <ol className="space-y-2.5">
            {entries.map((entry, idx) => {
              const rank = idx + 1;
              const isSelf = Boolean(currentUserUid && entry.uid === currentUserUid);
              const badgeCls =
                RANK_BADGE_STYLES[rank] ?? 'bg-[#FFFBEB] text-[#1C1917] border-[#1C1917]';

              return (
                <li
                  key={entry.uid}
                  className={`rounded-2xl border-2 px-3 sm:px-3.5 py-2.5 flex items-center justify-between gap-2.5 transition-colors ${
                    isSelf
                      ? 'border-[#0F766E] bg-[#CCFBF1]/60'
                      : rank === 1
                        ? 'border-[#1C1917] bg-[#FFFBEB]'
                        : 'border-[#1C1917]/60 bg-[#FFFFFF]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl border-2 flex items-center justify-center text-xs font-black font-mono tabular-nums shrink-0 ${badgeCls}`}
                      aria-label={`Rank ${rank}`}
                    >
                      {rank === 1 ? (
                        <Crown className="w-4 h-4" aria-hidden="true" />
                      ) : rank <= 3 ? (
                        <Medal className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        rank
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-black text-[#1C1917] truncate max-w-[140px] sm:max-w-[180px]">
                          {entry.displayName}
                        </span>
                        {isSelf && (
                          <span className="text-xs font-black px-1.5 py-0.5 rounded-md bg-[#0F766E] text-white shrink-0">
                            YOU
                          </span>
                        )}
                        {rank === 1 && (
                          <span className="text-xs font-black px-1.5 py-0.5 rounded-md bg-[#FEF3C7] border border-[#1C1917] text-[#B45309] shrink-0">
                            Ustad #1
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-[#57534E] truncate">
                        {entry.dialect === 'pothohari' ? 'Pothohari' : 'Majhi'} ·{' '}
                        {getStageShortLabel(entry.learningGoal)} · {entry.completedLessonsCount}{' '}
                        {entry.completedLessonsCount === 1 ? 'lesson' : 'lessons'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    {isMohars ? (
                      <>
                        <div className="inline-flex items-center gap-1 text-sm font-black font-mono tabular-nums text-[#1C1917]">
                          <Coins className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                          <span>{entry.mohars.toLocaleString()}</span>
                        </div>
                        <p className="text-xs font-bold font-mono tabular-nums text-[#EA580C]">
                          {entry.streakDays}d streak
                        </p>
                      </>
                    ) : (
                      <>
                        <div className="inline-flex items-center gap-1 text-sm font-black font-mono tabular-nums text-[#EA580C]">
                          <Flame className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                          <span>{entry.streakDays}d</span>
                        </div>
                        <p className="text-xs font-bold font-mono tabular-nums text-[#57534E]">
                          {entry.mohars.toLocaleString()} Mohars
                        </p>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
};

export const MoharLeaderboard: React.FC<MoharLeaderboardProps> = ({
  currentUserUid,
  currentUserVerified,
  currentDisplayName,
  localMohars,
  localStreakDays,
  scaffolding,
  soundMuted = false,
  onOpenAuth,
  onJumpToLessons,
}) => {
  const [mobileMode, setMobileMode] = useState<LeaderboardMode>('mohars');
  const [moharLeaders, setMoharLeaders] = useState<LeaderboardEntry[]>([]);
  const [streakLeaders, setStreakLeaders] = useState<LeaderboardEntry[]>([]);
  const [selfEntry, setSelfEntry] = useState<LeaderboardEntry | null>(null);
  const [loadingMohars, setLoadingMohars] = useState(true);
  const [loadingStreak, setLoadingStreak] = useState(true);
  const [boardError, setBoardError] = useState<Error | null>(null);

  useEffect(() => {
    setLoadingMohars(true);
    setLoadingStreak(true);
    setBoardError(null);

    const unsubMohars = subscribeTopMoharsLeaderboard(
      (entries) => {
        setMoharLeaders(entries);
        setLoadingMohars(false);
      },
      (err) => {
        setBoardError(err);
        setLoadingMohars(false);
      }
    );

    const unsubStreak = subscribeTopStreakLeaderboard(
      (entries) => {
        setStreakLeaders(entries);
        setLoadingStreak(false);
      },
      (err) => {
        setBoardError(err);
        setLoadingStreak(false);
      }
    );

    let unsubSelf: (() => void) | null = null;
    if (currentUserUid && currentUserVerified) {
      unsubSelf = subscribeUserLeaderboardEntry(
        currentUserUid,
        (entry) => setSelfEntry(entry),
        () => {
          // Non-fatal if self entry hasn't synced yet
        }
      );
    } else {
      setSelfEntry(null);
    }

    return () => {
      unsubMohars();
      unsubStreak();
      unsubSelf?.();
    };
  }, [currentUserUid, currentUserVerified]);

  const myMoharRankIndex = currentUserUid
    ? moharLeaders.findIndex((e) => e.uid === currentUserUid)
    : -1;
  const myStreakRankIndex = currentUserUid
    ? streakLeaders.findIndex((e) => e.uid === currentUserUid)
    : -1;

  const friendlyErr = getFriendlyLeaderboardError(boardError);

  return (
    <div className="space-y-6">
      {/* Leaderboard Banner */}
      <div className="tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB]">
        <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
              <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Global{' '}
                <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-sm font-bold normal-case">
                  جُگنو
                </span>{' '}
                (Jugnu) Rankings
              </span>
            </div>
            <div className="overflow-visible">
              <NastaliqText
                voweled="مُہراں تے سٹریک دا مُقابلہ"
                plain="مہراں تے سٹریک دا مقابلہ"
                roman="Mohraan te Streak da Muqabala"
                scaffolding={scaffolding}
                size="md"
              />
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1C1917] tracking-tight">
              Mohar &amp; Daily Streak Leaderboard
            </h2>
            <p className="text-xs sm:text-sm font-semibold text-[#57534E] max-w-2xl">
              Compete globally with verified Punjabi learners. Earn Mohars from lessons, Aaj da Lafz check-ins, and Urdu Police challenges—and keep your daily Chai Streak burning.
            </p>
          </div>

          {/* Personal Standing Card */}
          <div className="tactile-card rounded-2xl bg-[#FFFFFF] p-4 sm:min-w-[280px] space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-[#0F766E] min-w-0">
                <UserCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {currentUserUid ? currentDisplayName || 'Your Standing' : 'Guest Standing'}
                </span>
              </span>
              {currentUserUid && currentUserVerified ? (
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#15803D] bg-[#DCFCE7] border border-[#16A34A] rounded-md px-2 py-0.5 shrink-0">
                  Live Synced
                </span>
              ) : (
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#B45309] bg-[#FEF3C7] border border-[#1C1917]/40 rounded-md px-2 py-0.5 shrink-0">
                  Local Only
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-xl border-2 border-[#1C1917] bg-[#FFFBEB] p-2">
                <p className="text-xs font-extrabold uppercase text-[#57534E]">Mohars</p>
                <p className="text-lg font-black font-mono tabular-nums text-[#1C1917]">
                  {(selfEntry?.mohars ?? localMohars).toLocaleString()}
                </p>
                <p className="text-xs font-bold text-[#57534E]">
                  {myMoharRankIndex >= 0
                    ? `Rank #${myMoharRankIndex + 1} Top 10`
                    : currentUserVerified
                      ? 'Climb into Top 10'
                      : 'Sign in to rank'}
                </p>
              </div>
              <div className="rounded-xl border-2 border-[#1C1917] bg-[#FFFBEB] p-2">
                <p className="text-xs font-extrabold uppercase text-[#57534E]">Daily Streak</p>
                <p className="text-lg font-black font-mono tabular-nums text-[#EA580C]">
                  {selfEntry?.streakDays ?? localStreakDays}d
                </p>
                <p className="text-xs font-bold text-[#57534E]">
                  {myStreakRankIndex >= 0
                    ? `Rank #${myStreakRankIndex + 1} Top 10`
                    : currentUserVerified
                      ? 'Climb into Top 10'
                      : 'Sign in to rank'}
                </p>
              </div>
            </div>

            {!currentUserUid || !currentUserVerified ? (
              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  onOpenAuth();
                }}
                className="tactile-btn w-full rounded-xl bg-[#BE185D] hover:bg-[#9D174D] text-white min-h-[44px] px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {!currentUserUid
                    ? 'Sign In Free to Post Score'
                    : 'Verify Email to Join Top 10'}
                </span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  onJumpToLessons();
                }}
                className="tactile-btn w-full rounded-xl bg-[#0F766E] hover:bg-[#0D5F58] text-white min-h-[44px] px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Earn More Mohars</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {friendlyErr && (
        <div
          role="alert"
          className="tactile-card rounded-2xl p-4 bg-[#FEE2E2] border-2 border-[#DC2626] flex items-start gap-3 text-xs sm:text-sm font-bold text-[#991B1B]"
        >
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-[#DC2626]" aria-hidden="true" />
          <div className="space-y-1">
            <p>{friendlyErr.message}</p>
            {friendlyErr.quotaUrl && (
              <p className="text-xs break-all underline">
                {friendlyErr.quotaUrl}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Mobile Board Switcher */}
      <div className="lg:hidden inline-flex w-full p-1 rounded-2xl bg-[#FEF3C7] border-2 border-[#1C1917] gap-1">
        <button
          type="button"
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            setMobileMode('mohars');
          }}
          className={`flex-1 min-h-[44px] rounded-xl px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
            mobileMode === 'mohars'
              ? 'bg-[#1C1917] text-[#FEF3C7]'
              : 'text-[#1C1917] hover:bg-[#FFFFFF]'
          }`}
        >
          <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Top 10 Mohars</span>
        </button>
        <button
          type="button"
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            setMobileMode('streak');
          }}
          className={`flex-1 min-h-[44px] rounded-xl px-3 py-2 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors ${
            mobileMode === 'streak'
              ? 'bg-[#1C1917] text-[#FEF3C7]'
              : 'text-[#1C1917] hover:bg-[#FFFFFF]'
          }`}
        >
          <Flame className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Top 10 Daily Streak</span>
        </button>
      </div>

      {/* Desktop: Side-by-side Top 10 Mohars & Top 10 Daily Streak; Mobile: Active Selected Board */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className={mobileMode === 'mohars' ? 'block' : 'hidden lg:block'}>
          <BoardPanel
            title="Top 10 Mohar Champions"
            subtitle="Highest accumulated gold Mohars worldwide"
            mode="mohars"
            entries={moharLeaders}
            loading={loadingMohars}
            currentUserUid={currentUserUid}
          />
        </div>

        <div className={mobileMode === 'streak' ? 'block' : 'hidden lg:block'}>
          <BoardPanel
            title="Top 10 Daily Chai Streaks"
            subtitle="Longest consecutive daily Punjabi practice streaks"
            mode="streak"
            entries={streakLeaders}
            loading={loadingStreak}
            currentUserUid={currentUserUid}
          />
        </div>
      </div>

      {/* Cultural Note */}
      <div className="tactile-card rounded-2xl p-4 bg-[#FFFBEB] flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-[#57534E]">
        <span className="inline-flex items-center gap-2">
          <Award className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
          <span>
            Only your public display name, dialect, learning stage, Mohars, and streak appear on the board—your email stays strictly private.
          </span>
        </span>
      </div>
    </div>
  );
};
