import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Coins,
  Flame,
  MapPin,
  Share2,
  Sparkles,
  Sunrise,
  X,
} from 'lucide-react';
import { Dialect, Lesson, ScaffoldingStage } from '../../types/learning';
import {
  getTomorrowWordOfTheDay,
  getWordOfTheDay,
} from '../../lib/aajDaLafzService';
import { playSoftTapFeedback } from '../../lib/soundEffects';

interface TodayFinishModalProps {
  isOpen: boolean;
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  streakDays: number;
  mohars: number;
  completedLessonsCount: number;
  totalLessons: number;
  nextLesson: Lesson;
  soundMuted: boolean;
  onClose: () => void;
}

export const TodayFinishModal: React.FC<TodayFinishModalProps> = ({
  isOpen,
  dialect,
  scaffolding,
  streakDays,
  mohars,
  completedLessonsCount,
  totalLessons,
  nextLesson,
  soundMuted,
  onClose,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [shareState, setShareState] = useState<'idle' | 'copied'>('idle');

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const timer = window.setTimeout(() => closeBtnRef.current?.focus(), 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(timer);
    };
  }, [isOpen, onClose]);

  const now = new Date();
  const todayWord = getWordOfTheDay(now).entry;
  const tomorrowWord = getTomorrowWordOfTheDay(now).entry;

  const shareSummary = [
    `جُگنو (Jugnu) — Ajj da kam mukk gaya!`,
    `Daily 3/3 complete (${dialect === 'pothohari' ? 'Pothohari' : 'Majhi'})`,
    `Streak: ${streakDays}d · Mohars: ${mohars} · Progress: ${completedLessonsCount}/${totalLessons} lessons`,
    `Word of the Day: ${todayWord.roman} (${todayWord.english})`,
    `Tomorrow's word teaser: ${tomorrowWord.roman}`,
  ].join('\n');

  const handleShareResult = async () => {
    playSoftTapFeedback('tap', soundMuted);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'جُگنو (Jugnu) — Daily Finish',
          text: shareSummary,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }

    try {
      await navigator.clipboard.writeText(shareSummary);
      setShareState('copied');
      window.setTimeout(() => setShareState('idle'), 2400);
    } catch {
      setShareState('copied');
      window.setTimeout(() => setShareState('idle'), 2400);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="today-finish-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="today-finish-title"
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#1C1917]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto tactile-card rounded-3xl bg-[#FFFBEB]"
          >
            <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
            <div className="p-5 sm:p-6 space-y-5 overflow-visible">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                    <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Daily 3/3 Complete</span>
                  </p>
                  <h2 id="today-finish-title" className="text-2xl font-black text-[#1C1917]">
                    Ajj da kam mukk gaya!
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-[#57534E]">
                    You completed today’s lesson, memory review, and Word of the Day.
                  </p>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    onClose();
                  }}
                  aria-label="Close today's finish screen"
                  className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] min-w-[44px] min-h-[44px] flex items-center justify-center text-[#1C1917] shrink-0"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {/* Result Metrics */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FFFFFF] p-3">
                  <Flame className="w-4 h-4 text-[#EA580C] mx-auto mb-1" aria-hidden="true" />
                  <p className="text-lg font-black tabular-nums text-[#1C1917]">{streakDays}d</p>
                  <p className="text-xs font-bold text-[#57534E]">Streak</p>
                </div>
                <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FFFFFF] p-3">
                  <Coins className="w-4 h-4 text-[#F59E0B] mx-auto mb-1" aria-hidden="true" />
                  <p className="text-lg font-black tabular-nums text-[#1C1917]">{mohars}</p>
                  <p className="text-xs font-bold text-[#57534E]">Mohars</p>
                </div>
                <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FFFFFF] p-3">
                  <Sparkles className="w-4 h-4 text-[#BE185D] mx-auto mb-1" aria-hidden="true" />
                  <p className="text-lg font-black tabular-nums text-[#BE185D]">
                    {completedLessonsCount}/{totalLessons}
                  </p>
                  <p className="text-xs font-bold text-[#57534E]">Lessons</p>
                </div>
              </div>

              {/* Tomorrow Teaser Card */}
              <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FEF3C7] p-4 space-y-2.5 overflow-visible">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                  <Sunrise className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Tomorrow’s Teaser</span>
                </div>
                <div className="flex items-center justify-between gap-3 overflow-visible">
                  <div>
                    <p className="text-xs font-bold text-[#57534E]">Next Aaj da Lafz</p>
                    <p className="text-base font-black text-[#1C1917]">
                      {tomorrowWord.roman} — <span className="text-[#0F766E]">{tomorrowWord.english}</span>
                    </p>
                  </div>
                  <span
                    dir="rtl"
                    lang="pa-Arab"
                    className="nastaliq-compact text-2xl text-[#1C1917] shrink-0"
                  >
                    {scaffolding === 1 ? tomorrowWord.shahmukhiVoweled : tomorrowWord.shahmukhiPlain}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#57534E] inline-flex items-center gap-1.5 pt-1 border-t border-[#1C1917]/15 w-full">
                  <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" aria-hidden="true" />
                  <span>
                    Up next on GT Road: <strong className="text-[#1C1917]">{nextLesson.title}</strong> ({nextLesson.landmark})
                  </span>
                </p>
              </div>

              {/* Share Result + Close */}
              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleShareResult}
                  className="flex-1 tactile-btn rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white min-h-[48px] px-4 py-2.5 text-sm font-extrabold inline-flex items-center justify-center gap-2"
                >
                  {shareState === 'copied' ? (
                    <>
                      <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Result Copied!</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Share Today’s Result</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    onClose();
                  }}
                  className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] min-h-[48px] px-5 py-2.5 text-sm font-extrabold text-[#1C1917]"
                >
                  Back to Road
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
