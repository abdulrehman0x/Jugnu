import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Sparkles } from 'lucide-react';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import { stopPunjabiAccentAudio } from '../../lib/aajDaLafzService';
import { playSoftTapFeedback } from '../../lib/soundEffects';
import { AajDaLafzStickyNote } from './AajDaLafzStickyNote';

interface AajDaLafzMobileModalProps {
  isOpen: boolean;
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  streakDays: number;
  checkedInToday: boolean;
  soundMuted?: boolean;
  onCheckInWord: (dateKey: string) => void;
  onClose: () => void;
}

export const AajDaLafzMobileModal: React.FC<AajDaLafzMobileModalProps> = ({
  isOpen,
  dialect,
  scaffolding,
  streakDays,
  checkedInToday,
  soundMuted = false,
  onCheckInWord,
  onClose,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const handleDismiss = () => {
    playSoftTapFeedback('tap', soundMuted);
    stopPunjabiAccentAudio();
    onClose();
  };

  useEffect(() => {
    if (!isOpen) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        stopPunjabiAccentAudio();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(focusTimer);
      stopPunjabiAccentAudio();
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="aaj-da-lafz-mobile-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="aaj-da-lafz-modal-title"
          onClick={handleDismiss}
          className="md:hidden fixed inset-0 z-50 bg-[#1C1917]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto tactile-card rounded-3xl bg-[#FFFBEB] p-3.5 sm:p-4"
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl border border-[#1C1917] bg-[#FEF08A] flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#9D174D]" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2
                    id="aaj-da-lafz-modal-title"
                    className="text-sm font-extrabold text-[#1C1917] truncate"
                  >
                    Today’s Aaj da Lafz
                  </h2>
                  <p className="text-xs font-bold text-[#57534E] truncate">
                    Daily Punjabi Word · Tap audio or check in
                  </p>
                </div>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={handleDismiss}
                aria-label="Close Aaj da Lafz popup"
                className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] min-w-[44px] min-h-[44px] flex items-center justify-center text-[#1C1917] shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Pinned Sticky Note Body */}
            <div className="pb-2.5">
              <AajDaLafzStickyNote
                dialect={dialect}
                scaffolding={scaffolding}
                streakDays={streakDays}
                checkedInToday={checkedInToday}
                soundMuted={soundMuted}
                onCheckInWord={onCheckInWord}
              />
            </div>

            {/* Bottom Thumb-Friendly Dismiss Action */}
            <div className="pt-2">
              <button
                type="button"
                onClick={handleDismiss}
                className="tactile-btn w-full rounded-xl bg-[#0F766E] text-white min-h-[48px] px-4 py-2.5 text-sm font-extrabold hover:bg-[#0D9488] transition-colors"
              >
                Continue to Lessons
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
