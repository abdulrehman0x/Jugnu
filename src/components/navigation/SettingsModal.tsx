import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  ShieldCheck,
  Coins,
  RotateCcw,
  Moon,
  Sun,
} from 'lucide-react';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import { NastaliqText } from '../shahmukhi/NastaliqText';
import { playSoftTapFeedback } from '../../lib/soundEffects';
import {
  MAX_STREAK_FREEZES,
  STREAK_FREEZE_COST,
} from '../../lib/fsrsRepository';

interface SettingsModalProps {
  isOpen: boolean;
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  soundMuted: boolean;
  calmMode: boolean;
  mohars: number;
  streakFreezes: number;
  bestStreakDays: number;
  onChangeDialect: (dialect: Dialect) => void;
  onChangeScaffolding: (stage: ScaffoldingStage) => void;
  onToggleSoundMuted: () => void;
  onToggleCalmMode: () => void;
  onBuyStreakFreeze: () => void;
  onRequestReset: () => void;
  onClose: () => void;
}

const SCRIPT_OPTIONS: Array<{
  stage: ScaffoldingStage;
  label: string;
  desc: string;
}> = [
  {
    stage: 1,
    label: 'Easy',
    desc: 'Full vowel marks and Roman letters help you read every word.',
  },
  {
    stage: 2,
    label: 'Medium',
    desc: 'Natural everyday script with Roman reading support.',
  },
  {
    stage: 3,
    label: 'Expert',
    desc: 'Pure unvoweled Shahmukhi script with Roman hints hidden.',
  },
];

const LIVE_SAMPLE: Record<
  Dialect,
  { voweled: string; plain: string; roman: string; label: string }
> = {
  majhi: {
    voweled: 'تُسی کِیویں او؟ — اِک کَڑَک چاہ بَݨاؤ',
    plain: 'تسی کیویں او؟ — اک کڑک چاہ بݨاؤ',
    roman: 'Tussi kiven o? — Ikk kaṛak chaah baṇao',
    label: 'Majhi (Lahore)',
  },
  pothohari: {
    voweled: 'تُساں کیسے او؟ — اِک کَڑَک چاہ بَݨاؤ جی',
    plain: 'تساں کیسے او؟ — اک کڑک چاہ بݨاؤ جی',
    roman: 'Tussaan kasay o? — Ikk kaṛak chaah baṇao jee',
    label: 'Pothohari (Pindi/Islamabad)',
  },
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  dialect,
  scaffolding,
  soundMuted,
  calmMode,
  mohars,
  streakFreezes,
  bestStreakDays,
  onChangeDialect,
  onChangeScaffolding,
  onToggleSoundMuted,
  onToggleCalmMode,
  onBuyStreakFreeze,
  onRequestReset,
  onClose,
}) => {
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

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
    const focusTimer = window.setTimeout(() => closeBtnRef.current?.focus(), 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      window.clearTimeout(focusTimer);
    };
  }, [isOpen, onClose]);

  const sample = LIVE_SAMPLE[dialect];
  const activeOption =
    SCRIPT_OPTIONS.find((o) => o.stage === scaffolding) ?? SCRIPT_OPTIONS[0];
  const canAffordFreeze = mohars >= STREAK_FREEZE_COST;
  const atFreezeCap = streakFreezes >= MAX_STREAK_FREEZES;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="settings-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#1C1917]/65 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto tactile-card rounded-3xl bg-[#FFFBEB]"
          >
            <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
            <div className="p-4 sm:p-6 space-y-5">
              {/* Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl border-2 border-[#1C1917] bg-[#FEF3C7] flex items-center justify-center shrink-0">
                    <SlidersHorizontal className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 id="settings-modal-title" className="text-xl font-black text-[#1C1917]">
                      Learning Settings
                    </h2>
                    <p className="text-xs sm:text-sm font-semibold text-[#44403C]">
                      Dialect, script comfort, sound, Calm mode, and streak freezes
                    </p>
                  </div>
                </div>
                <button
                  ref={closeBtnRef}
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    onClose();
                  }}
                  aria-label="Close settings"
                  className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] min-w-[44px] min-h-[44px] flex items-center justify-center text-[#1C1917] shrink-0"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              {/* Dialect Switcher */}
              <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FFFFFF] p-4 space-y-2.5">
                <p className="text-sm font-black text-[#0F766E]">
                  1. Punjabi Dialect
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    aria-pressed={dialect === 'majhi'}
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      onChangeDialect('majhi');
                    }}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border-2 border-[#1C1917] text-start transition-colors ${
                      dialect === 'majhi'
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <span className="block text-sm font-extrabold">Majhi · Lahore</span>
                    <span
                      className={`block text-xs sm:text-sm mt-0.5 ${
                        dialect === 'majhi' ? 'text-white/95' : 'text-[#44403C]'
                      }`}
                    >
                      Uses Tussi, kiven, jaaṇa (Lahore, Gujranwala, Kasur)
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={dialect === 'pothohari'}
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      onChangeDialect('pothohari');
                    }}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border-2 border-[#1C1917] text-start transition-colors ${
                      dialect === 'pothohari'
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <span className="block text-sm font-extrabold">Pothohari · Pindi / Islamabad</span>
                    <span
                      className={`block text-xs sm:text-sm mt-0.5 ${
                        dialect === 'pothohari' ? 'text-white/95' : 'text-[#44403C]'
                      }`}
                    >
                      Uses Tussaan, miki, julna (Rawalpindi, Jhelum, Chakwal)
                    </span>
                  </button>
                </div>
              </div>

              {/* Script Comfort: Easy / Medium / Expert */}
              <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FFFFFF] p-4 space-y-3">
                <p className="text-sm font-black text-[#9D174D]">
                  2. Learn to Read the Script
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {SCRIPT_OPTIONS.map((opt) => {
                    const active = scaffolding === opt.stage;
                    return (
                      <button
                        key={opt.stage}
                        type="button"
                        aria-pressed={active}
                        onClick={() => {
                          playSoftTapFeedback('tap', soundMuted);
                          onChangeScaffolding(opt.stage);
                        }}
                        className={`min-h-[56px] px-3.5 py-2.5 rounded-xl border-2 border-[#1C1917] text-start transition-colors ${
                          active
                            ? 'bg-[#9D174D] text-white'
                            : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                        }`}
                      >
                        <span className="block text-sm font-black">{opt.label}</span>
                        <span
                          className={`block text-xs mt-1 leading-snug font-medium ${
                            active ? 'text-white/95' : 'text-[#44403C]'
                          }`}
                        >
                          {opt.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="rounded-xl bg-[#FEF3C7]/70 border border-[#1C1917]/15 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 overflow-visible">
                  <span className="text-xs sm:text-sm font-semibold text-[#44403C]">
                    <span className="font-extrabold text-[#1C1917]">
                      {sample.label} · {activeOption.label}:
                    </span>{' '}
                    {activeOption.desc}
                  </span>
                  <div className="overflow-visible shrink-0">
                    <NastaliqText
                      voweled={sample.voweled}
                      plain={sample.plain}
                      roman={sample.roman}
                      scaffolding={scaffolding}
                      size="sm"
                      align="end"
                    />
                  </div>
                </div>
              </div>

              {/* Streak Freeze & Sound / Calm Mode / Reset */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FFFFFF] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-black text-[#0F766E]">
                      <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Chai Streak Freezes</span>
                    </span>
                    <span className="text-xs sm:text-sm font-extrabold tabular-nums text-[#1C1917]">
                      {streakFreezes}/{MAX_STREAK_FREEZES} held
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-medium text-[#44403C] leading-relaxed">
                    Missed days never erase lessons, Mohars, collectible stickers, or your best streak ({bestStreakDays}d).
                  </p>
                  <button
                    type="button"
                    disabled={!canAffordFreeze || atFreezeCap}
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      onBuyStreakFreeze();
                    }}
                    className="tactile-tile w-full rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] disabled:opacity-55 min-h-[44px] px-3 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917] inline-flex items-center justify-center gap-1.5"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#B45309]" aria-hidden="true" />
                    <span>
                      {atFreezeCap
                        ? 'Max Streak Freezes Held'
                        : canAffordFreeze
                          ? `Buy Streak Freeze (${STREAK_FREEZE_COST} Mohars)`
                          : `Need ${STREAK_FREEZE_COST} Mohars (have ${mohars})`}
                    </span>
                  </button>
                </div>

                <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FFFFFF] p-4 flex flex-col justify-between gap-2.5">
                  <p className="text-sm font-black text-[#1C1917]">Sound, Motion &amp; Reset</p>
                  <button
                    type="button"
                    aria-pressed={soundMuted}
                    onClick={onToggleSoundMuted}
                    className="tactile-tile w-full rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] min-h-[44px] px-3 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917] inline-flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-2">
                      {soundMuted ? (
                        <VolumeX className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                      ) : (
                        <Volume2 className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                      )}
                      <span>Soft Dhol &amp; Tap Audio</span>
                    </span>
                    <span className={soundMuted ? 'text-[#DC2626]' : 'text-[#0F766E]'}>
                      {soundMuted ? 'Muted' : 'On'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={calmMode}
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      onToggleCalmMode();
                    }}
                    className="tactile-tile w-full rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] min-h-[44px] px-3 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917] inline-flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-2">
                      {calmMode ? (
                        <Moon className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                      ) : (
                        <Sun className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
                      )}
                      <span>Calm Mode (Pause Motion)</span>
                    </span>
                    <span className={calmMode ? 'text-[#0F766E]' : 'text-[#44403C]'}>
                      {calmMode ? 'On' : 'Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      onClose();
                      onRequestReset();
                    }}
                    className="tactile-tile w-full rounded-xl bg-[#FEF2F2] hover:bg-[#FEE2E2] min-h-[44px] px-3 py-2 text-xs sm:text-sm font-extrabold text-[#DC2626] inline-flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset Saved Progress</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    onClose();
                  }}
                  className="tactile-btn rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white min-h-[44px] px-6 py-2 text-sm font-extrabold"
                >
                  Done
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
