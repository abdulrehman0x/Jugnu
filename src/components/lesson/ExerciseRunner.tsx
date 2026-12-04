import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Flame,
  ArrowRight,
  RotateCcw,
  Clock,
  Coins,
  Volume2,
  VolumeX,
  Music,
  SlidersHorizontal,
} from 'lucide-react';
import {
  playSoftDholCompletion,
  playSoftTapFeedback,
} from '../../lib/soundEffects';
import {
  Dialect,
  Exercise,
  Lesson,
  ScaffoldingStage,
  TruckArtSticker,
  WordToken,
} from '../../types/learning';
import { PHRASE_MAP } from '../../data/curriculum';
import { NastaliqText } from '../shahmukhi/NastaliqText';
import { UstadMascot, UstadMood } from '../heritage/UstadMascot';
import { PhoolPattiDivider, TruckArtStickerCard } from '../heritage/TruckArtFrame';
import {
  FeedbackPersona,
  generatePersonaFeedback,
} from '../../lib/personaFeedbackEngine';
import {
  PersonaRoastCard,
  PersonaSelectorBar,
} from '../feedback/PersonaFeedbackPanel';

interface ExerciseRunnerProps {
  lesson: Lesson;
  unitSticker?: TruckArtSticker;
  willUnlockSticker: boolean;
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  persona: FeedbackPersona;
  soundMuted?: boolean;
  onToggleSoundMuted?: () => void;
  onChangePersona: (p: FeedbackPersona) => void;
  onChangeScaffolding: (s: ScaffoldingStage) => void;
  onCompleteLesson: (results: {
    lessonId: string;
    missedPhraseIds: string[];
    correctCount: number;
    totalCount: number;
    earnedMohars: number;
  }) => void;
  onOpenSettings?: () => void;
  onExit: () => void;
}

const PERSONA_CORRECT_BANNERS: Record<FeedbackPersona, string[]> = {
  dramatic_phupho: [
    'Haaye sadqay! Aaj Bilal naalon vi changaa jawab ditta!',
    'Shukar ae, aaj Phupho di izzat bach gayi!',
    'Wah! Chalo hun chaah le ke aao is khushi vich!',
  ],
  strict_taya: [
    'Shabash! Bilkul GT Road de ustaad waang jawab ditta!',
    'Sahi gall ae! Adab te saaf Punjabi dono poore nen!',
    'Wah jee wah! Na ik nakhra, na ik ghalti!',
  ],
  chill_yaar: [
    'Oye hoye! Scene on ae bro, chaa gaye guru!',
    'Heavy scene ae yaar! Zero burger vibes!',
    'Swaad aa gya! Samosa double ho jaave!',
  ],
};

const PERSONA_WRONG_BANNERS: Record<FeedbackPersona, string[]> = {
  dramatic_phupho: [
    'Haaye Allah! Saima di beti ne taan ik second vich kar lena si!',
    'Tauba tauba, Phupho da dil baith gya—ik waari hor wekho!',
  ],
  strict_taya: [
    'Eh kamm Lahore de gate bahar chhad aao—dobara dhyan naal wekho!',
    'Ghalat! Pehlaan sawal changi tarah parho, fer jawab deyo!',
  ],
  chill_yaar: [
    'Arrey news anchor sahab, thoda dhaba mode on karo—try again!',
    'Koi scene nahi yaar, ik ghunt chaah piyo te fer try maaro!',
  ],
};

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 1000003;
  }
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (seed * 16807) % 2147483647;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const ExerciseRunner: React.FC<ExerciseRunnerProps> = ({
  lesson,
  unitSticker,
  willUnlockSticker,
  dialect,
  scaffolding,
  persona,
  soundMuted = false,
  onToggleSoundMuted,
  onChangePersona,
  onChangeScaffolding,
  onCompleteLesson,
  onOpenSettings,
  onExit,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [combo, setCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [missedPhraseIds, setMissedPhraseIds] = useState<string[]>([]);
  const [isFinished, setIsFinished] = useState(false);
  const [dholCaption, setDholCaption] = useState<string | null>(null);

  // Per-exercise state
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [selectedTileIds, setSelectedTileIds] = useState<string[]>([]);
  const [selectedUrduId, setSelectedUrduId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [pairMismatchFlash, setPairMismatchFlash] = useState<string | null>(null);

  // Register rapid-fire optional timer
  const [timedMode, setTimedMode] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15);

  // Feedback banner state
  const [feedback, setFeedback] = useState<{
    status: 'correct' | 'wrong';
    headline: string;
    tip: string;
    expectedAnswer?: string;
    expectedRoman?: string;
  } | null>(null);

  const exercise: Exercise | undefined = lesson.exercises[currentIndex];
  const phrase = exercise ? PHRASE_MAP[exercise.phraseId] : undefined;

  // Reset per-exercise inputs when moving to next question
  useEffect(() => {
    setSelectedOptionId(null);
    setSelectedTileIds([]);
    setSelectedUrduId(null);
    setMatchedPairIds([]);
    setPairMismatchFlash(null);
    setFeedback(null);
    setSecondsLeft(15);
  }, [currentIndex, lesson.id]);

  // Rapid-fire countdown for register_card when enabled
  useEffect(() => {
    if (!timedMode || !exercise || exercise.type !== 'register_card' || feedback || isFinished) {
      return;
    }
    if (secondsLeft <= 0) {
      // Auto-submit timeout as wrong so learner gets immediate tip
      setCombo(0);
      setMissedPhraseIds((prev) =>
        prev.includes(exercise.phraseId) ? prev : [...prev, exercise.phraseId]
      );
      setFeedback({
        status: 'wrong',
        headline: 'Waqt mukk gaya! Koi gal nahi, hor chaah piyo!',
        tip: exercise.explanation,
      });
      return;
    }
    const t = window.setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => window.clearTimeout(t);
  }, [timedMode, exercise, secondsLeft, feedback, isFinished]);

  // Build shuffled tile bank for tile_builder
  const tileBank = useMemo(() => {
    if (!exercise || exercise.type !== 'tile_builder' || !phrase) {
      return { expectedTokens: [] as WordToken[], allTokens: [] as Array<WordToken & { bankId: string }> };
    }
    const variant = dialect === 'majhi' ? phrase.majhi : phrase.pothohari;
    const expectedTokens = variant.wordBreakdown;
    const rawPool = [
      ...expectedTokens.map((t, idx) => ({ ...t, bankId: `exp-${idx}-${t.id}` })),
      ...exercise.distractorTokens.map((t, idx) => ({ ...t, bankId: `dist-${idx}-${t.id}` })),
    ];
    return {
      expectedTokens,
      allTokens: deterministicShuffle(rawPool, `${exercise.id}-${dialect}`),
    };
  }, [exercise, phrase, dialect]);

  // Build shuffled right column for false_friend_match
  const shuffledPunjabiPairs = useMemo(() => {
    if (!exercise || exercise.type !== 'false_friend_match') return [];
    return deterministicShuffle(exercise.pairs, `${exercise.id}-${dialect}-match`);
  }, [exercise, dialect]);

  const canCheck = useMemo(() => {
    if (!exercise || feedback) return false;
    if (exercise.type === 'tile_builder') return selectedTileIds.length > 0;
    if (exercise.type === 'false_friend_match') {
      return matchedPairIds.length === exercise.pairs.length;
    }
    return selectedOptionId !== null;
  }, [exercise, feedback, selectedTileIds, matchedPairIds, selectedOptionId]);

  const handleCheck = useCallback(() => {
    if (!exercise || !phrase || feedback) return;

    let isCorrect = false;
    let tip = phrase.urduComparison.tip;
    let expectedAnswer: string | undefined;
    let expectedRoman: string | undefined;

    if (exercise.type === 'tile_builder') {
      const builtTexts = selectedTileIds
        .map((bid) => tileBank.allTokens.find((t) => t.bankId === bid)?.shahmukhiPlain ?? '')
        .join(' ');
      const targetTexts = tileBank.expectedTokens.map((t) => t.shahmukhiPlain).join(' ');
      isCorrect = builtTexts === targetTexts;
      const variant = dialect === 'majhi' ? phrase.majhi : phrase.pothohari;
      expectedAnswer = scaffolding === 1 ? variant.shahmukhiVoweled : variant.shahmukhiPlain;
      expectedRoman = variant.roman;
    } else if (exercise.type === 'nuqta_detective') {
      isCorrect = selectedOptionId === exercise.correctOptionId;
      tip = exercise.explanation;
    } else if (exercise.type === 'dhaba_dialogue') {
      isCorrect = selectedOptionId === exercise.correctOptionId;
      tip = exercise.explanation;
      const correctOpt = exercise.options.find((o) => o.id === exercise.correctOptionId);
      if (correctOpt) {
        const v = dialect === 'majhi' ? correctOpt.majhi : correctOpt.pothohari;
        expectedAnswer = scaffolding === 1 ? v.shahmukhiVoweled : v.shahmukhiPlain;
        expectedRoman = v.roman;
      }
    } else if (exercise.type === 'register_card') {
      isCorrect = selectedOptionId === exercise.correctOptionId;
      tip = exercise.explanation;
      const correctOpt = exercise.options.find((o) => o.id === exercise.correctOptionId);
      if (correctOpt) {
        const v = dialect === 'majhi' ? correctOpt.majhi : correctOpt.pothohari;
        expectedAnswer = scaffolding === 1 ? v.shahmukhiVoweled : v.shahmukhiPlain;
        expectedRoman = v.roman;
      }
    } else if (exercise.type === 'false_friend_match') {
      isCorrect = matchedPairIds.length === exercise.pairs.length;
      tip = exercise.explanation;
    }

    if (isCorrect) {
      playSoftTapFeedback('correct', soundMuted);
      const nextCombo = combo + 1;
      setCorrectCount((c) => c + 1);
      setCombo(nextCombo);
      const pool = PERSONA_CORRECT_BANNERS[persona];
      const banner =
        nextCombo >= 5
          ? `${nextCombo} in a row! Tussi Lahore de sher o!`
          : nextCombo === 3
          ? 'Hat-trick! 3 in a row—Chaa gaye guru!'
          : pool[currentIndex % pool.length];
      setFeedback({
        status: 'correct',
        headline: banner,
        tip,
        expectedAnswer,
        expectedRoman,
      });
    } else {
      playSoftTapFeedback('wrong', soundMuted);
      setCombo(0);
      setMissedPhraseIds((prev) =>
        prev.includes(exercise.phraseId) ? prev : [...prev, exercise.phraseId]
      );
      const pool = PERSONA_WRONG_BANNERS[persona];
      const banner = pool[currentIndex % pool.length];
      setFeedback({
        status: 'wrong',
        headline: banner,
        tip,
        expectedAnswer,
        expectedRoman,
      });
    }
  }, [
    exercise,
    phrase,
    feedback,
    selectedTileIds,
    tileBank,
    dialect,
    scaffolding,
    selectedOptionId,
    matchedPairIds.length,
    soundMuted,
    combo,
    persona,
    currentIndex,
  ]);

  const handleContinue = useCallback(() => {
    if (currentIndex + 1 < lesson.exercises.length) {
      playSoftTapFeedback('tap', soundMuted);
      setCurrentIndex((i) => i + 1);
    } else {
      const earnedMohars = lesson.rewardMohars + correctCount * 5;
      const played = playSoftDholCompletion(soundMuted);
      setDholCaption(
        played
          ? 'Soft Punjabi dhol celebration beat played — Shabash!'
          : 'Dhol celebration sound muted (unmute anytime in the top bar).'
      );
      setIsFinished(true);
      onCompleteLesson({
        lessonId: lesson.id,
        missedPhraseIds,
        correctCount,
        totalCount: lesson.exercises.length,
        earnedMohars,
      });
    }
  }, [
    currentIndex,
    lesson.exercises.length,
    lesson.id,
    lesson.rewardMohars,
    soundMuted,
    correctCount,
    missedPhraseIds,
    onCompleteLesson,
  ]);

  // Keyboard accessibility: 1-4 options, Enter to check/continue
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isFinished || !exercise) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        tag === 'BUTTON' ||
        tag === 'A'
      ) {
        return;
      }
      if (e.key === 'Enter') {
        e.preventDefault();
        if (feedback) {
          handleContinue();
        } else if (canCheck) {
          handleCheck();
        }
        return;
      }

      if (feedback) return;
      const num = parseInt(e.key, 10);
      if (!Number.isNaN(num) && num >= 1 && num <= 4) {
        if (
          exercise.type === 'nuqta_detective' ||
          exercise.type === 'dhaba_dialogue' ||
          exercise.type === 'register_card'
        ) {
          const opt = exercise.options[num - 1];
          if (opt) {
            playSoftTapFeedback('tap', soundMuted);
            setSelectedOptionId(opt.id);
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFinished, exercise, feedback, canCheck, handleCheck, handleContinue, soundMuted]);

  // Handle false friend pairing click
  const handlePunjabiMatchClick = (punjabiId: string) => {
    if (!selectedUrduId || matchedPairIds.includes(punjabiId)) return;
    if (selectedUrduId === punjabiId) {
      playSoftTapFeedback('correct', soundMuted);
      const nextMatched = [...matchedPairIds, punjabiId];
      setMatchedPairIds(nextMatched);
      setSelectedUrduId(null);
      setPairMismatchFlash(null);
    } else {
      playSoftTapFeedback('wrong', soundMuted);
      setPairMismatchFlash(punjabiId);
      window.setTimeout(() => setPairMismatchFlash(null), 450);
    }
  };

  if (isFinished) {
    const accuracy = Math.round((correctCount / lesson.exercises.length) * 100);
    const earnedMohars = lesson.rewardMohars + correctCount * 5;
    const missedSwaps = missedPhraseIds
      .map((pid) => PHRASE_MAP[pid])
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .map((p) => ({
        urdu: p.urduComparison.urduRoman.split(/\s+/)[0] || p.urduComparison.urduRoman,
        punjabi: (dialect === 'majhi' ? p.majhi : p.pothohari).roman,
      }));

    const personaReaction = generatePersonaFeedback({
      persona,
      score: accuracy,
      dialect,
      detectedUrduWords: missedSwaps.map((s) => s.urdu),
      suggestedSwaps: missedSwaps,
      context: 'lesson_result',
      lessonTitle: lesson.title,
    });

    return (
      <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB] text-center relative"
        >
          <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
          <div className="p-6 sm:p-8 space-y-6 relative overflow-visible">
            <div className="flex justify-center">
              <UstadMascot
                mood={personaReaction.mascotMood}
                persona={persona}
                size="lg"
              />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold text-[#0F766E] uppercase tracking-wider">
                Lesson Complete · {lesson.landmark}
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-[#1C1917]">
                {accuracy >= 95
                  ? 'Oye hoye! Chaa gaye guru!'
                  : accuracy >= 75
                  ? 'Changaa kamm! Keep rolling!'
                  : 'Chalo fer chaah peeke try maaro!'}
              </h2>
              <p className="text-sm text-[#44403C]">
                You completed <span className="font-extrabold text-[#1C1917]">{lesson.title}</span>.
                {missedPhraseIds.length > 0
                  ? ` ${missedPhraseIds.length} tricky phrase${missedPhraseIds.length > 1 ? 's' : ''} saved to your memory cards.`
                  : ' Zero mistakes—saved smoothly to your memory cards!'}
              </p>
              {dholCaption && (
                <p
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#1C1917]/25 bg-[#FFFFFF] px-3 py-1.5 text-xs font-extrabold text-[#0F766E]"
                >
                  <Music className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{dholCaption}</span>
                </p>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-2">
              <div className="tactile-card rounded-2xl p-3 sm:p-4 bg-[#FFFFFF]">
                <p className="text-xs font-extrabold text-[#57534E]">Accuracy</p>
                <p className="text-xl sm:text-2xl font-black font-mono tabular-nums text-[#1C1917] mt-1">
                  {accuracy}%
                </p>
              </div>
              <div className="tactile-card rounded-2xl p-3 sm:p-4 bg-[#DCFCE7]">
                <p className="text-xs font-extrabold text-[#15803D]">Solved</p>
                <p className="text-xl sm:text-2xl font-black font-mono tabular-nums text-[#15803D] mt-1">
                  {correctCount}/{lesson.exercises.length}
                </p>
              </div>
              <div className="tactile-card rounded-2xl p-3 sm:p-4 bg-[#FEF3C7]">
                <p className="text-xs font-extrabold text-[#B45309]">Earned</p>
                <p className="text-xl sm:text-2xl font-black font-mono tabular-nums text-[#1C1917] mt-1 inline-flex items-center justify-center gap-1">
                  +{earnedMohars}
                  <Coins className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                </p>
              </div>
            </div>

            {/* Character Persona Feedback & Shareable Roast */}
            <PersonaRoastCard
              persona={persona}
              onChangePersona={onChangePersona}
              soundMuted={soundMuted}
              reaction={personaReaction}
              shareButtonLabel="Share Challan / Roast"
              sharePayload={{
                title: `Lesson Report: ${lesson.title}`,
                subtitle: `${lesson.landmark} · ${correctCount}/${lesson.exercises.length} drills solved`,
                score: accuracy,
                scoreLabel: 'Accuracy',
                dialect,
                reaction: personaReaction,
                highlights:
                  missedSwaps.length > 0
                    ? missedSwaps.map(
                        (s) => `Practice trap '${s.urdu}' → '${s.punjabi}'`
                      )
                    : [`Mastered all ${lesson.exercises.length} drills without a slip!`],
                footerNote: `Earned +${earnedMohars} Mohars on جُگنو (Jugnu)`,
              }}
            />

            {willUnlockSticker && unitSticker && (
              <div className="space-y-3 text-start pt-2">
                <PhoolPattiDivider />
                <div className="flex items-center gap-2 text-sm font-extrabold text-[#9D174D]">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Collectible Sticker Unlocked!</span>
                </div>
                <TruckArtStickerCard sticker={unitSticker} unlocked scaffolding={scaffolding} />
              </div>
            )}

            {onOpenSettings && (
              <div className="rounded-2xl border-2 border-[#1C1917]/20 bg-[#FFFFFF] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-start">
                <p className="text-xs sm:text-sm font-semibold text-[#44403C]">
                  Started in <strong className="text-[#1C1917]">Majhi</strong> &amp;{' '}
                  <strong className="text-[#1C1917]">Easy mode</strong>. Want Pothohari or Medium / Expert script?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    onOpenSettings();
                  }}
                  className="tactile-tile rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <SlidersHorizontal className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  <span>Dialect &amp; Script Settings</span>
                </button>
              </div>
            )}

            <div className="pt-2">
              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  onExit();
                }}
                className="w-full min-h-[48px] tactile-btn rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white px-6 py-4 text-base font-extrabold inline-flex items-center justify-center gap-2"
              >
                <span>Back to GT Road</span>
                <ArrowRight className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  if (!exercise || !phrase) return null;

  const progressPct = Math.round(((currentIndex + (feedback ? 1 : 0)) / lesson.exercises.length) * 100);

  const mascotMood: UstadMood = feedback
    ? feedback.status === 'correct'
      ? combo >= 3
        ? 'toast'
        : combo === 2
        ? 'wink'
        : 'happy'
      : 'shocked'
    : 'idle';

  return (
    <div className="max-w-3xl mx-auto py-4 sm:py-6 px-3 sm:px-4 pb-56">
      {/* Runner Top HUD */}
      <div className="flex items-center gap-2.5 sm:gap-4 mb-5 sm:mb-6">
        <button
          type="button"
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            onExit();
          }}
          aria-label="Exit lesson"
          className="tactile-tile rounded-xl bg-[#FFFFFF] min-w-[44px] min-h-[44px] flex items-center justify-center text-[#1C1917] hover:bg-[#FEF3C7] shrink-0"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* Progress Bar */}
        <div
          role="progressbar"
          aria-valuenow={progressPct}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Lesson progress"
          className="flex-1 h-4 rounded-full bg-[#FEF3C7] border-2 border-[#1C1917] overflow-hidden"
        >
          <motion.div
            className="h-full bg-[#0D9488]"
            initial={false}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        <span className="text-xs font-extrabold text-[#0F766E] whitespace-nowrap shrink-0">
          {progressPct}%
        </span>

        {onToggleSoundMuted && (
          <button
            type="button"
            onClick={onToggleSoundMuted}
            aria-pressed={soundMuted}
            aria-label={soundMuted ? 'Unmute dhol and tap sounds' : 'Mute dhol and tap sounds'}
            title={soundMuted ? 'Sound Muted — Tap to Unmute' : 'Sound On — Tap to Mute'}
            className={`tactile-tile rounded-xl min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 ${
              soundMuted
                ? 'bg-[#FEF3C7] text-[#57534E]'
                : 'bg-[#FFFFFF] text-[#0F766E] hover:bg-[#CCFBF1]'
            }`}
          >
            {soundMuted ? (
              <VolumeX className="w-4 h-4" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
        )}

        <div
          className="flex items-center gap-1 text-sm font-black font-mono tabular-nums text-[#EA580C] shrink-0"
          title={combo >= 3 ? `${combo}x Chai Combo!` : 'Current streak'}
        >
          <Flame className="w-4 h-4 fill-[#FDE68A]" aria-hidden="true" />
          <span>{combo}x</span>
        </div>
      </div>

      {/* Main Exercise Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={exercise.id}
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -16 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF]"
        >
          <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
          <div className="p-4 sm:p-8 space-y-6">
          {/* Exercise Kicker & Persona Switcher */}
          <div className="space-y-3 pb-4 border-b border-[#1C1917]/15">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                  <span>
                    Drill {currentIndex + 1} of {lesson.exercises.length}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {exercise.type === 'tile_builder' && 'Shahmukhi Sentence Builder'}
                    {exercise.type === 'nuqta_detective' && 'Script & Nuqta Detective'}
                    {exercise.type === 'false_friend_match' && 'Urdu vs. Punjabi Matcher'}
                    {exercise.type === 'dhaba_dialogue' && 'Dhaba & Campus Dialogue'}
                    {exercise.type === 'register_card' && 'Register & Meaning Check'}
                  </span>
                </div>
                <p className="text-xs font-semibold text-[#57534E] mt-1">
                  Dialect: {dialect === 'majhi' ? 'Majhi (Lahore)' : 'Pothohari (Pindi/Islamabad)'}
                </p>
              </div>

              <UstadMascot
                mood={mascotMood}
                persona={persona}
                size="sm"
              />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <PersonaSelectorBar
                persona={persona}
                onChangePersona={onChangePersona}
                soundMuted={soundMuted}
                label="Drill Critic"
              />

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold text-[#44403C]">
                  Script:
                </span>
                <div
                  role="group"
                  aria-label="Choose script reading mode"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FEF3C7] border-2 border-[#1C1917]"
                >
                  {(
                    [
                      { stage: 1, label: 'Easy' },
                      { stage: 2, label: 'Medium' },
                      { stage: 3, label: 'Expert' },
                    ] as const
                  ).map((opt) => {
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
                        className={`min-h-[36px] px-2.5 sm:px-3 rounded-lg text-xs font-extrabold transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#0F766E] text-white shadow-sm'
                            : 'text-[#1C1917] hover:bg-[#FFFFFF]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* MODE 1: SHAHMUKHI TILE SENTENCE BUILDER (RTL) */}
          {exercise.type === 'tile_builder' && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-black text-[#1C1917]">
                  Build this in Punjabi Shahmukhi:
                </h2>
                <p className="text-lg font-bold text-[#0F766E]">
                  “{exercise.promptEnglish}”
                </p>
                <p className="text-xs font-medium text-[#57534E]">
                  {exercise.contextHint} · Tap word tiles below to arrange them right-to-left.
                </p>
              </div>

              {/* RTL Answer Rail */}
              <div
                dir="rtl"
                lang="pa-Arab"
                aria-label="Your Shahmukhi sentence"
                className="min-h-24 rounded-2xl border-2 border-dashed border-[#0D9488] bg-[#FFFBEB] p-4 flex flex-wrap items-center gap-3 overflow-visible"
              >
                {selectedTileIds.length === 0 ? (
                  <span dir="ltr" className="text-sm font-semibold text-[#57534E] mx-auto text-center">
                    Tap Shahmukhi tiles below to build your sentence (Right → Left)
                  </span>
                ) : (
                  selectedTileIds.map((bankId) => {
                    const token = tileBank.allTokens.find((t) => t.bankId === bankId);
                    if (!token) return null;
                    return (
                      <button
                        key={bankId}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() => {
                          playSoftTapFeedback('tap', soundMuted);
                          setSelectedTileIds((prev) => prev.filter((id) => id !== bankId));
                        }}
                        className="tactile-tile rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] px-4 py-2 min-h-[48px] text-center overflow-visible"
                      >
                        <span
                          dir="rtl"
                          lang="pa-Arab"
                          className="nastaliq-compact block text-xl sm:text-2xl text-[#1C1917]"
                        >
                          {scaffolding === 1 ? token.shahmukhiVoweled : token.shahmukhiPlain}
                        </span>
                        {scaffolding !== 3 && (
                          <span dir="ltr" className="block text-xs font-bold text-[#57534E]">
                            {token.roman}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Word Bank */}
              <div
                dir="rtl"
                lang="pa-Arab"
                className="flex flex-wrap items-center justify-center gap-3 pt-2 overflow-visible"
              >
                {tileBank.allTokens.map((token) => {
                  const isUsed = selectedTileIds.includes(token.bankId);
                  return (
                    <button
                      key={token.bankId}
                      type="button"
                      disabled={isUsed || Boolean(feedback)}
                      onClick={() => {
                        playSoftTapFeedback('tap', soundMuted);
                        setSelectedTileIds((prev) => [...prev, token.bankId]);
                      }}
                      className={`tactile-tile rounded-xl px-4 py-2 min-h-[48px] text-center overflow-visible ${
                        isUsed
                          ? 'bg-[#F3F4F6] text-transparent border-[#1C1917]/20 shadow-none opacity-35'
                          : 'bg-[#FFFFFF] hover:bg-[#CCFBF1] text-[#1C1917]'
                      }`}
                    >
                      <span
                        dir="rtl"
                        lang="pa-Arab"
                        className="nastaliq-compact block text-xl sm:text-2xl"
                      >
                        {scaffolding === 1 ? token.shahmukhiVoweled : token.shahmukhiPlain}
                      </span>
                      {scaffolding !== 3 && (
                        <span dir="ltr" className="block text-xs font-bold text-[#0F766E]">
                          {token.roman}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedTileIds.length > 0 && !feedback && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setSelectedTileIds([]);
                    }}
                    className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#57534E] hover:text-[#1C1917]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear tiles</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* MODE 2: SCRIPT & NUQTA DETECTIVE */}
          {exercise.type === 'nuqta_detective' && (
            <div className="space-y-6">
              <div className="space-y-1.5">
                <h2 className="text-xl sm:text-2xl font-black text-[#1C1917]">
                  {exercise.prompt}
                </h2>
                <p className="text-xs font-bold text-[#BE185D]">
                  Target: {exercise.targetLetterName} · Position: {exercise.positionLabel}
                </p>
              </div>

              {/* Calligraphic Spotlight */}
              <div className="tactile-card rounded-2xl bg-[#FFFBEB] p-6 flex flex-col sm:flex-row items-center justify-around gap-6 overflow-visible">
                <div className="text-center overflow-visible">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E] mb-1">
                    Target Letter
                  </p>
                  <p
                    dir="rtl"
                    lang="pa-Arab"
                    className="nastaliq-text text-5xl text-[#BE185D] px-5 py-2"
                  >
                    {exercise.targetLetter}
                  </p>
                </div>
                <div className="h-12 w-px bg-[#1C1917]/15 hidden sm:block" />
                <div className="text-center overflow-visible">
                  <p className="text-xs font-bold text-[#57534E] mb-1">Word in Context</p>
                  <NastaliqText
                    voweled={exercise.sampleWordVoweled}
                    plain={exercise.sampleWordPlain}
                    roman={`${exercise.sampleWordRoman} — "${exercise.sampleWordMeaning}"`}
                    scaffolding={scaffolding === 3 ? 2 : scaffolding}
                    size="xl"
                    align="center"
                  />
                </div>
              </div>

              {/* Option Cards */}
              <div className="grid grid-cols-1 gap-3">
                {exercise.options.map((opt, idx) => {
                  const selected = selectedOptionId === opt.id;
                  const isCorrectOpt = feedback && opt.id === exercise.correctOptionId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => {
                        playSoftTapFeedback('tap', soundMuted);
                        setSelectedOptionId(opt.id);
                      }}
                      className={`tactile-btn rounded-2xl p-4 min-h-[56px] text-start flex items-center justify-between gap-4 ${
                        isCorrectOpt
                          ? 'bg-[#DCFCE7]'
                          : selected
                          ? 'bg-[#CCFBF1]'
                          : 'bg-[#FFFFFF] hover:bg-[#FFFBEB]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-lg border-2 border-[#1C1917] bg-[#FEF3C7] text-xs font-mono font-bold text-[#1C1917] flex items-center justify-center shrink-0">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm sm:text-base font-bold text-[#1C1917]">
                            {opt.label}
                          </p>
                          <p className="text-xs text-[#57534E] mt-0.5">{opt.hint}</p>
                        </div>
                      </div>
                      <span
                        dir="rtl"
                        lang="pa-Arab"
                        className="nastaliq-compact text-2xl text-[#1C1917] shrink-0 px-2"
                      >
                        {opt.shahmukhi}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODE 3: URDU VS. PUNJABI FALSE FRIEND MATCHER */}
          {exercise.type === 'false_friend_match' && (
            <div className="space-y-5">
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-black text-[#1C1917]">
                  {exercise.prompt}
                </h2>
                <p className="text-xs font-semibold text-[#57534E]">
                  Tap an Urdu card on the left, then tap its Punjabi twin on the right ({matchedPairIds.length}/{exercise.pairs.length} matched).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Left Column: Urdu */}
                <div className="space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">Urdu</p>
                  {exercise.pairs.map((pair) => {
                    const matched = matchedPairIds.includes(pair.id);
                    const selected = selectedUrduId === pair.id;
                    return (
                      <button
                        key={pair.id}
                        type="button"
                        disabled={matched || Boolean(feedback)}
                        onClick={() => {
                          playSoftTapFeedback('tap', soundMuted);
                          setSelectedUrduId(pair.id);
                        }}
                        className={`w-full min-h-[56px] tactile-tile rounded-2xl p-3.5 text-start transition-colors ${
                          matched
                            ? 'bg-[#DCFCE7] border-[#16A34A] opacity-80'
                            : selected
                            ? 'bg-[#FEF3C7]'
                            : 'bg-[#FFFFFF] hover:bg-[#FFFBEB]'
                        }`}
                      >
                        <p
                          dir="rtl"
                          lang="ur"
                          className="nastaliq-compact text-xl text-[#1C1917]"
                        >
                          {pair.urduScript}
                        </p>
                        <p className="text-xs font-bold text-[#57534E] mt-0.5">
                          {pair.urduRoman} · <span className="text-[#1C1917]">{pair.english}</span>
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Right Column: Pakistani Punjabi */}
                <div className="space-y-3">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                    Punjabi ({dialect === 'majhi' ? 'Majhi' : 'Pothohari'})
                  </p>
                  {shuffledPunjabiPairs.map((pair) => {
                    const matched = matchedPairIds.includes(pair.id);
                    const flashing = pairMismatchFlash === pair.id;
                    const script =
                      dialect === 'majhi'
                        ? pair.punjabiMajhiScript
                        : pair.punjabiPothohariScript;
                    const roman =
                      dialect === 'majhi'
                        ? pair.punjabiMajhiRoman
                        : pair.punjabiPothohariRoman;

                    return (
                      <button
                        key={pair.id}
                        type="button"
                        disabled={matched || Boolean(feedback)}
                        onClick={() => handlePunjabiMatchClick(pair.id)}
                        className={`w-full min-h-[56px] tactile-tile rounded-2xl p-3.5 text-start transition-colors ${
                          matched
                            ? 'bg-[#DCFCE7] border-[#16A34A] opacity-80'
                            : flashing
                            ? 'bg-[#FEE2E2] border-[#DC2626]'
                            : selectedUrduId
                            ? 'bg-[#CCFBF1] hover:bg-[#99F6E4]'
                            : 'bg-[#FFFFFF]'
                        }`}
                      >
                        <NastaliqText
                          voweled={script}
                          plain={script}
                          roman={roman}
                          scaffolding={scaffolding}
                          size="sm"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* MODE 4: DHABA & CAMPUS DIALOGUE FILL-IN-THE-BLANK */}
          {exercise.type === 'dhaba_dialogue' && (
            <div className="space-y-6">
              <div className="space-y-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0F766E]">
                  Scene · {exercise.setting}
                </span>
                <h2 className="text-xl sm:text-2xl font-black text-[#1C1917]">
                  {exercise.replyPromptEnglish}
                </h2>
              </div>

              {/* Dialogue Bubble */}
              <div className="tactile-card rounded-2xl p-5 bg-[#FFFBEB] space-y-2 overflow-visible">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
                  {exercise.speakerName} says:
                </p>
                {(() => {
                  const line =
                    dialect === 'majhi'
                      ? exercise.speakerLineMajhi
                      : exercise.speakerLinePothohari;
                  return (
                    <NastaliqText
                      voweled={line.shahmukhiVoweled}
                      plain={line.shahmukhiPlain}
                      roman={line.roman}
                      scaffolding={scaffolding}
                      size="lg"
                    />
                  );
                })()}
                <p className="text-xs font-semibold text-[#57534E] pt-1">
                  “{exercise.speakerLineEnglish}”
                </p>
              </div>

              {/* Reply Choices */}
              <div className="grid grid-cols-1 gap-3">
                {exercise.options.map((opt, idx) => {
                  const v = dialect === 'majhi' ? opt.majhi : opt.pothohari;
                  const selected = selectedOptionId === opt.id;
                  const isCorrectOpt = feedback && opt.id === exercise.correctOptionId;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => {
                        playSoftTapFeedback('tap', soundMuted);
                        setSelectedOptionId(opt.id);
                      }}
                      className={`tactile-btn rounded-2xl p-4 min-h-[56px] text-start flex items-center justify-between gap-4 ${
                        isCorrectOpt
                          ? 'bg-[#DCFCE7]'
                          : selected
                          ? 'bg-[#CCFBF1]'
                          : 'bg-[#FFFFFF] hover:bg-[#FFFBEB]'
                      }`}
                    >
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <span className="w-7 h-7 rounded-lg border-2 border-[#1C1917] bg-[#FEF3C7] text-xs font-mono font-bold text-[#1C1917] flex items-center justify-center shrink-0 mt-1">
                          {idx + 1}
                        </span>
                        <div className="flex-1 min-w-0">
                          <NastaliqText
                            voweled={v.shahmukhiVoweled}
                            plain={v.shahmukhiPlain}
                            roman={v.roman}
                            scaffolding={scaffolding}
                            size="md"
                          />
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* MODE 5: RAPID-FIRE MEANING & REGISTER CARDS */}
          {exercise.type === 'register_card' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#BE185D]">
                    Register Check ·{' '}
                    {exercise.targetRegister === 'formal'
                      ? 'Respectful (Tussi / Tussaan)'
                      : 'Casual (Tu / Peer)'}
                  </span>
                  <h2 className="text-xl sm:text-2xl font-black text-[#1C1917] mt-0.5">
                    {exercise.promptQuestion}
                  </h2>
                </div>

                {/* Optional Blitz Timer Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    setTimedMode((t) => !t);
                    setSecondsLeft(15);
                  }}
                  className={`tactile-tile rounded-xl px-3 min-h-[44px] text-xs font-bold inline-flex items-center gap-1.5 font-mono tabular-nums ${
                    timedMode ? 'bg-[#FEF3C7] text-[#EA580C]' : 'bg-[#FFFBEB] text-[#1C1917]'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{timedMode ? `Blitz: ${secondsLeft}s` : 'Enable 15s Blitz'}</span>
                </button>
              </div>

              <div className="tactile-card rounded-2xl p-4 bg-[#FFFBEB]">
                <p className="text-sm font-bold text-[#1C1917]">
                  Situation: <span className="font-semibold text-[#57534E]">{exercise.scenario}</span>
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {exercise.options.map((opt, idx) => {
                  const v = dialect === 'majhi' ? opt.majhi : opt.pothohari;
                  const selected = selectedOptionId === opt.id;
                  const isCorrectOpt = feedback && opt.id === exercise.correctOptionId;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => {
                        playSoftTapFeedback('tap', soundMuted);
                        setSelectedOptionId(opt.id);
                      }}
                      className={`tactile-btn rounded-2xl p-4 min-h-[56px] text-start flex items-start gap-3 ${
                        isCorrectOpt
                          ? 'bg-[#DCFCE7]'
                          : selected
                          ? 'bg-[#CCFBF1]'
                          : 'bg-[#FFFFFF] hover:bg-[#FFFBEB]'
                      }`}
                    >
                      <span className="w-7 h-7 rounded-lg border-2 border-[#1C1917] bg-[#FEF3C7] text-xs font-mono font-bold text-[#1C1917] flex items-center justify-center shrink-0 mt-1">
                        {idx + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <NastaliqText
                          voweled={v.shahmukhiVoweled}
                          plain={v.shahmukhiPlain}
                          roman={v.roman}
                          scaffolding={scaffolding}
                          size="md"
                        />
                        <p className="text-xs font-semibold text-[#57534E] mt-1">
                          {opt.english} · <span className="text-[#BE185D] font-bold">{opt.registerTag}</span>
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Check Action Button inside card when no feedback yet */}
          {!feedback && (
            <div className="pt-4 border-t border-[#1C1917]/15 flex items-center justify-between gap-4">
              <span className="text-xs font-medium text-[#57534E] hidden sm:inline">
                Shortcut: Press <kbd className="font-mono font-bold px-1.5 py-0.5 rounded border border-[#1C1917]/30 bg-[#FFFBEB]">Enter</kbd> to check
              </span>
              <button
                type="button"
                disabled={!canCheck}
                onClick={handleCheck}
                className="w-full sm:w-auto ms-auto min-h-[48px] tactile-btn rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white px-7 py-3.5 text-sm sm:text-base font-extrabold"
              >
                Check Answer
              </button>
            </div>
          )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Tactile Bottom Feedback Drawer */}
      <AnimatePresence>
        {feedback && (
          <motion.div
            role="region"
            aria-live="polite"
            aria-label="Drill feedback"
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`fixed inset-x-0 bottom-0 z-40 border-t-4 border-[#1C1917] px-4 py-4 sm:py-5 max-h-[46vh] overflow-y-auto pb-[calc(1rem+env(safe-area-inset-bottom))] ${
              feedback.status === 'correct' ? 'bg-[#DCFCE7]' : 'bg-[#FEE2E2]'
            }`}
          >
            <div className="max-w-3xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
              <div className="flex items-start gap-3">
                <UstadMascot
                  mood={mascotMood}
                  persona={persona}
                  size="sm"
                  className="hidden sm:flex shrink-0"
                />
                {feedback.status === 'correct' ? (
                  <CheckCircle2 className="w-7 h-7 text-[#16A34A] shrink-0 mt-0.5 sm:hidden" aria-hidden="true" />
                ) : (
                  <AlertCircle className="w-7 h-7 text-[#DC2626] shrink-0 mt-0.5 sm:hidden" aria-hidden="true" />
                )}
                <div className="space-y-1">
                  <h3
                    className={`text-base sm:text-lg font-black ${
                      feedback.status === 'correct' ? 'text-[#15803D]' : 'text-[#B91C1C]'
                    }`}
                  >
                    {feedback.headline}
                  </h3>
                  {feedback.status === 'wrong' && feedback.expectedAnswer && (
                    <div className="pt-0.5">
                      <p className="text-xs font-bold text-[#B91C1C]">Expected answer:</p>
                      <p dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg text-[#1C1917]">
                        {feedback.expectedAnswer}
                      </p>
                      {feedback.expectedRoman && (
                        <p className="text-xs font-bold text-[#B91C1C]">{feedback.expectedRoman}</p>
                      )}
                    </div>
                  )}
                  <p className="text-xs sm:text-sm font-medium text-[#1C1917]">
                    {feedback.tip}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleContinue}
                className={`w-full sm:w-auto min-h-[48px] tactile-btn rounded-xl px-6 py-3.5 text-sm sm:text-base font-extrabold text-white shrink-0 whitespace-nowrap ${
                  feedback.status === 'correct'
                    ? 'bg-[#16A34A] hover:bg-[#15803D]'
                    : 'bg-[#DC2626] hover:bg-[#B91C1C]'
                }`}
              >
                {currentIndex + 1 < lesson.exercises.length ? 'Continue' : 'Finish Lesson'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
