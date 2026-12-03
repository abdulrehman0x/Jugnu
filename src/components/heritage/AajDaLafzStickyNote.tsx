import React, { useEffect, useId, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Volume2,
  CheckCircle2,
  Flame,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Clock,
  Loader2,
  Music,
} from 'lucide-react';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import {
  LafzAudioMode,
  getLocalDateKey,
  getTimeUntilLocalMidnight,
  getWordOfTheDay,
  playPunjabiAccentAudio,
  stopPunjabiAccentAudio,
} from '../../lib/aajDaLafzService';
import { playSoftDholCompletion, playSoftTapFeedback } from '../../lib/soundEffects';

interface AajDaLafzStickyNoteProps {
  dialect?: Dialect;
  scaffolding: ScaffoldingStage;
  streakDays: number;
  checkedInToday: boolean;
  soundMuted?: boolean;
  onCheckInWord: (dateKey: string) => void;
}

export const AajDaLafzStickyNote: React.FC<AajDaLafzStickyNoteProps> = ({
  dialect = 'majhi',
  scaffolding,
  streakDays,
  checkedInToday,
  soundMuted = false,
  onCheckInWord,
}) => {
  const panelId = useId();
  const [now, setNow] = useState<Date>(() => new Date());
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [audioPhase, setAudioPhase] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [activeAudioMode, setActiveAudioMode] = useState<LafzAudioMode>('word');
  const [audioHint, setAudioHint] = useState<string | null>(null);
  const [justCheckedIn, setJustCheckedIn] = useState(false);
  const [dholPlayedOnCheckIn, setDholPlayedOnCheckIn] = useState(false);

  useEffect(() => {
    const syncClock = () => setNow(new Date());
    const timer = window.setInterval(syncClock, 30_000);
    return () => {
      window.clearInterval(timer);
      stopPunjabiAccentAudio();
    };
  }, []);

  const { entry, dayNumber, totalWords } = getWordOfTheDay(now);
  const countdown = getTimeUntilLocalMidnight(now);
  const todayKey = getLocalDateKey(now);

  const handlePlayAudio = (mode: LafzAudioMode = 'word') => {
    playSoftTapFeedback('tap', soundMuted);
    setAudioHint(null);
    setActiveAudioMode(mode);
    void playPunjabiAccentAudio(entry, {
      mode,
      dialect,
      onLoading: () => setAudioPhase('loading'),
      onStart: () => setAudioPhase('playing'),
      onEnd: () => setAudioPhase('idle'),
      onError: (msg) => {
        setAudioPhase('idle');
        setAudioHint(msg);
      },
    });
  };

  const handleCheckIn = () => {
    if (checkedInToday) return;
    onCheckInWord(todayKey);
    const played = playSoftDholCompletion(soundMuted);
    setDholPlayedOnCheckIn(played);
    setJustCheckedIn(true);
    window.setTimeout(() => setJustCheckedIn(false), 3600);
  };

  const handleToggleChallenge = () => {
    playSoftTapFeedback('tap', soundMuted);
    setChallengeOpen((open) => !open);
  };

  return (
    <div className="relative pt-4">
      {/* Truck-Art Marigold Push-Pin Pinned at Top Center */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20"
      >
        <svg viewBox="0 0 48 48" className="w-9 h-9">
          <line x1="24" y1="26" x2="24" y2="44" stroke="#1C1917" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="20" r="12" fill="#DB2777" stroke="#1C1917" strokeWidth="2.4" />
          <circle cx="24" cy="16" r="7.5" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.8" />
          <circle cx="21" cy="13.5" r="2.3" fill="#FFFBEB" />
        </svg>
      </div>

      {/* Pinned Golden Sticky Note Sheet */}
      <article
        aria-label={`Aaj da Lafz Word of the Day: ${entry.roman}`}
        className="relative select-text rounded-3xl border-2 border-[#1C1917] bg-gradient-to-br from-[#FEF9C3] via-[#FEF08A] to-[#FDE68A] shadow-[0_6px_0_#1C1917] overflow-hidden"
      >
        {/* Subtle Folded Golden Paper Corner at Bottom-Right */}
        <svg
          aria-hidden="true"
          viewBox="0 0 32 32"
          className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 z-10"
        >
          <polygon points="0,32 32,0 32,32" fill="#D97706" opacity="0.18" />
          <polygon points="0,32 8,8 32,0" fill="#FFFBEB" opacity="0.85" />
          <polyline
            points="0,32 8,8 32,0"
            fill="none"
            stroke="#92400E"
            strokeOpacity="0.32"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>

        <div className="px-4 sm:px-5 pt-6 pb-2.5 bg-[#F59E0B]/15 border-b-2 border-[#1C1917]/15 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
          <div className="flex items-center gap-1.5 text-[#78350F]">
            <span className="text-[#1C1917] font-black">Aaj da Lafz</span>
            <span className="text-[#1C1917]/40" aria-hidden="true">·</span>
            <span className="tabular-nums text-[#78350F]">
              Word {dayNumber}/{totalWords}
            </span>
          </div>

          <div className="flex items-center gap-2 tabular-nums">
            <span className="inline-flex items-center gap-1 text-[#9A3412] font-black">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{streakDays}d Streak</span>
            </span>
          </div>
        </div>

        <div className="p-4 sm:p-5 pb-6 space-y-3.5">
          <div className="text-center space-y-1.5 py-2 overflow-visible">
            <p
              dir="rtl"
              lang="pa-Arab"
              className="nastaliq-text text-4xl sm:text-5xl text-[#1C1917] font-normal py-2 px-1"
            >
              {scaffolding === 1 ? entry.shahmukhiVoweled : entry.shahmukhiPlain}
            </p>
            <p className="text-xl sm:text-2xl font-black text-[#9D174D] tracking-tight">
              {entry.roman}
            </p>
            <p className="text-xs font-mono font-bold text-[#451A03]">
              /{entry.phonetic}/ · {entry.partOfSpeech}
            </p>
            <p className="text-base sm:text-lg font-black text-[#1C1917] pt-1">
              {entry.english}
            </p>
            <p className="text-xs font-bold text-[#451A03]">
              Urdu baseline: <span className="text-[#991B1B] font-extrabold">{entry.urduEquivalent}</span>
            </p>
          </div>

          <div aria-live="polite" className="space-y-1.5">
            {audioPhase !== 'idle' && (
              <p className="text-center text-xs font-extrabold text-[#0F766E] bg-[#FFFBEB] rounded-xl px-3 py-1.5 border border-[#1C1917]/25">
                {audioPhase === 'loading'
                  ? `Preparing ${dialect === 'pothohari' ? 'Pothohari' : 'Lahori Majhi'} pronunciation...`
                  : `Playing Punjabi audio: “${activeAudioMode === 'example' ? entry.exampleRoman : entry.roman}”`}
              </p>
            )}
            {audioHint && (
              <p className="text-center text-xs font-bold text-[#9A3412] bg-[#FFFBEB] rounded-xl px-3 py-1.5 border border-[#1C1917]/25">
                {audioHint}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handlePlayAudio('word')}
              disabled={audioPhase === 'loading' && activeAudioMode === 'word'}
              className={`tactile-tile rounded-xl min-h-[44px] px-3.5 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
                audioPhase !== 'idle' && activeAudioMode === 'word'
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-[#FFFBEB] hover:bg-[#FFFFFF] text-[#1C1917]'
              }`}
            >
              {audioPhase === 'loading' && activeAudioMode === 'word' ? (
                <Loader2 className="w-4 h-4 shrink-0 animate-spin text-white" aria-hidden="true" />
              ) : (
                <Volume2
                  className={`w-4 h-4 shrink-0 ${
                    audioPhase === 'playing' && activeAudioMode === 'word'
                      ? 'text-white'
                      : 'text-[#0F766E]'
                  }`}
                  aria-hidden="true"
                />
              )}
              <span>
                {audioPhase === 'loading' && activeAudioMode === 'word'
                  ? 'Loading Audio...'
                  : audioPhase === 'playing' && activeAudioMode === 'word'
                    ? 'Playing Audio...'
                    : 'Play Audio Pronunciation'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleCheckIn}
              disabled={checkedInToday}
              className={`tactile-btn rounded-xl min-h-[44px] px-4 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap ${
                checkedInToday
                  ? 'bg-[#15803D] text-white opacity-100 cursor-default'
                  : 'bg-[#EA580C] hover:bg-[#C2410C] text-white'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                {checkedInToday
                  ? `Checked In Today (${streakDays}d)`
                  : 'Used It! / Check-in'}
              </span>
            </button>
          </div>

          <div aria-live="polite">
            {justCheckedIn && (
              <p className="text-center text-xs font-extrabold text-[#15803D] inline-flex items-center justify-center gap-1.5 w-full bg-[#FFFBEB] rounded-xl px-3 py-1.5 border border-[#15803D]/40">
                <Music className="w-3.5 h-3.5 text-[#15803D] shrink-0" aria-hidden="true" />
                <span>
                  Shabash! Streak is {streakDays}d (+5 Mohars)
                  {dholPlayedOnCheckIn ? ' · Soft dhol played!' : ' · Dhol muted'}
                </span>
              </p>
            )}
          </div>

          <button
            type="button"
            aria-expanded={challengeOpen}
            aria-controls={`${panelId}-${entry.id}`}
            onClick={handleToggleChallenge}
            className="w-full min-h-[44px] rounded-xl border-2 border-[#1C1917]/30 bg-[#FFFBEB] hover:bg-[#FFFFFF] px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-extrabold text-[#1C1917] transition-colors"
          >
            <span className="inline-flex items-center gap-1.5 tabular-nums text-[#451A03]">
              <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Next in {countdown.hours}h {countdown.minutes}m
              </span>
            </span>
            <span className="inline-flex items-center gap-1 text-[#9A3412]">
              <span>{challengeOpen ? 'Hide Daily Challenge' : 'Tap for Daily Challenge'}</span>
              {challengeOpen ? (
                <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {challengeOpen && (
              <motion.div
                id={`${panelId}-${entry.id}`}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-1 rounded-2xl border border-[#1C1917]/30 bg-[#FFFFFF] p-4 space-y-2.5 text-start overflow-visible">
                  <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-[#0F766E]">
                    <span className="inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Daily Challenge · {entry.challengeTitle}</span>
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[#1C1917] leading-relaxed">
                    {entry.challengePrompt}
                  </p>
                  <div className="rounded-xl border border-[#1C1917]/20 bg-[#FFFBEB] p-3 space-y-2 overflow-visible">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#BE185D]">
                        {dialect === 'pothohari' ? 'Pothohari Accent' : 'Lahori Majhi Accent'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePlayAudio('example')}
                        disabled={audioPhase === 'loading' && activeAudioMode === 'example'}
                        className={`rounded-xl border border-[#1C1917] min-h-[44px] px-3 py-1.5 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                          audioPhase !== 'idle' && activeAudioMode === 'example'
                            ? 'bg-[#0F766E] text-white'
                            : 'bg-[#FFFFFF] hover:bg-[#FEF3C7] text-[#0F766E]'
                        }`}
                      >
                        {audioPhase === 'loading' && activeAudioMode === 'example' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {audioPhase === 'loading' && activeAudioMode === 'example'
                            ? 'Loading...'
                            : audioPhase === 'playing' && activeAudioMode === 'example'
                              ? 'Playing...'
                              : 'Hear Example'}
                        </span>
                      </button>
                    </div>
                    <p
                      dir="rtl"
                      lang="pa-Arab"
                      className="nastaliq-compact text-lg sm:text-xl text-[#1C1917] py-1"
                    >
                      {entry.exampleShahmukhi}
                    </p>
                    <p className="text-xs font-extrabold text-[#0F766E]">
                      {entry.exampleRoman}
                    </p>
                    <p className="text-xs font-semibold text-[#57534E]">
                      “{entry.exampleEnglish}”
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </article>
    </div>
  );
};
