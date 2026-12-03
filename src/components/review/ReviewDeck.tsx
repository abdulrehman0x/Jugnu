import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Eye, Sparkles, BookOpen } from 'lucide-react';
import {
  Dialect,
  ScaffoldingStage,
} from '../../types/learning';
import { ALL_PHRASES, PHRASE_MAP } from '../../data/curriculum';
import {
  Grade,
  Rating,
  StoredFsrsCard,
  previewPhraseIntervals,
} from '../../lib/fsrsRepository';
import { NastaliqText } from '../shahmukhi/NastaliqText';
import { UstadMascot } from '../heritage/UstadMascot';
import { playSoftTapFeedback } from '../../lib/soundEffects';

interface ReviewDeckProps {
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  fsrsCards: Record<string, StoredFsrsCard>;
  dueIds: string[];
  soundMuted?: boolean;
  onRateCard: (phraseId: string, grade: Grade) => void;
  onStartQuickBrowse: (phraseId: string) => void;
}

export const ReviewDeck: React.FC<ReviewDeckProps> = ({
  dialect,
  scaffolding,
  fsrsCards,
  dueIds,
  soundMuted = false,
  onRateCard,
  onStartQuickBrowse,
}) => {
  const [revealed, setRevealed] = useState(false);
  const [browseAll, setBrowseAll] = useState(false);
  const [browseIndex, setBrowseIndex] = useState(0);

  const activePhraseId = browseAll
    ? ALL_PHRASES[browseIndex % ALL_PHRASES.length]?.id
    : dueIds[0];

  const activePhrase = activePhraseId ? PHRASE_MAP[activePhraseId] : undefined;
  const activeCard = activePhraseId ? fsrsCards[activePhraseId] : undefined;

  const intervals = useMemo(
    () => (activePhraseId ? previewPhraseIntervals(activeCard) : null),
    [activePhraseId, activeCard]
  );

  const totalTracked = Object.keys(fsrsCards).length;

  const handleGrade = (grade: Grade) => {
    if (!activePhraseId) return;
    playSoftTapFeedback(grade === Rating.Again ? 'wrong' : 'correct', soundMuted);
    onRateCard(activePhraseId, grade);
    setRevealed(false);
    if (browseAll) {
      setBrowseIndex((i) => (i + 1) % ALL_PHRASES.length);
    }
  };

  if (!browseAll && dueIds.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-6">
        <div className="tactile-card rounded-3xl bg-[#FFFBEB] overflow-hidden text-center">
          <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
          <div className="p-6 sm:p-8 space-y-6">
            <div className="flex justify-center">
              <UstadMascot mood="toast" size="lg" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                FSRS Spaced Repetition Queue Clear
              </p>
              <h2 className="text-2xl sm:text-3xl font-black text-[#1C1917]">
                Ajj da kam mukk gaya! Hun samosa khao.
              </h2>
              <p className="text-sm text-[#57534E] max-w-md mx-auto">
                Today’s review work is done! Every tracked phrase ({totalTracked} in your FSRS deck)
                is scheduled at its optimal memory interval.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  setBrowseAll(true);
                  setRevealed(false);
                }}
                className="tactile-btn min-h-[48px] rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white px-5 py-3 text-sm font-extrabold inline-flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>Practice All {ALL_PHRASES.length} Phrases</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!activePhrase || !intervals) return null;

  const variant = dialect === 'majhi' ? activePhrase.majhi : activePhrase.pothohari;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Deck Header */}
      <div className="tactile-card rounded-2xl bg-[#FFFFFF] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
            {browseAll ? 'Free Practice Mode' : 'FSRS Memory Scheduler'}
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-[#1C1917]">
            {browseAll
              ? `Phrase ${browseIndex + 1} of ${ALL_PHRASES.length}`
              : `${dueIds.length} Due Card${dueIds.length === 1 ? '' : 's'} Remaining`}
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono font-bold tabular-nums text-[#57534E]">
            Deck size: {totalTracked}/{ALL_PHRASES.length}
          </span>
          <button
            type="button"
            onClick={() => {
              playSoftTapFeedback('tap', soundMuted);
              setBrowseAll((b) => !b);
              setRevealed(false);
            }}
            className="tactile-tile rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] px-3.5 min-h-[44px] text-xs font-extrabold text-[#1C1917]"
          >
            {browseAll ? `Due Queue (${dueIds.length})` : `Browse All (${ALL_PHRASES.length})`}
          </button>
        </div>
      </div>

      {/* Flashcard Stage */}
      <motion.div
        key={activePhrase.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="tactile-card rounded-3xl bg-[#FFFFFF] overflow-hidden"
      >
        <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
        <div className="p-5 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-[#57534E]">
            <span className="text-[#BE185D]">
              Register: {activePhrase.register === 'formal' ? 'Formal (Tussi / Tussaan)' : activePhrase.register === 'casual' ? 'Casual (Tu / Peer)' : 'Universal'}
            </span>
            <span>
              Dialect: {dialect === 'majhi' ? 'Majhi' : 'Pothohari'}
            </span>
          </div>

          {/* Front Prompt */}
          <div className="py-5 px-4 rounded-2xl bg-[#FFFBEB] border-2 border-[#1C1917]/20 text-center space-y-2">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
              Translate to Pakistani Punjabi
            </p>
            <h3 className="text-2xl sm:text-3xl font-black text-[#1C1917]">
              {activePhrase.english}
            </h3>
            <p className="text-xs font-semibold text-[#57534E]">
              Urdu cue: {activePhrase.urduComparison.urduRoman}
            </p>
          </div>

          {!revealed ? (
            <div className="py-4 flex flex-col items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  setRevealed(true);
                }}
                className="tactile-btn min-h-[48px] rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white px-8 py-4 text-base font-extrabold inline-flex items-center gap-2"
              >
                <Eye className="w-5 h-5" aria-hidden="true" />
                <span>Reveal Shahmukhi Answer</span>
              </button>
              {!activeCard && (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    onStartQuickBrowse(activePhrase.id);
                  }}
                  className="min-h-[44px] px-3 text-xs font-extrabold text-[#BE185D] hover:underline"
                >
                  + Track this phrase in my FSRS deck
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {/* Revealed Nastaliq Answer */}
              <div className="rounded-2xl border-2 border-[#1C1917]/25 p-6 bg-[#FEF3C7]/65 text-center space-y-2 overflow-visible">
                <NastaliqText
                  voweled={variant.shahmukhiVoweled}
                  plain={variant.shahmukhiPlain}
                  roman={variant.roman}
                  scaffolding={scaffolding}
                  size="xl"
                  align="center"
                />
              </div>

              {/* Word-by-word RTL breakdown */}
              <div className="space-y-2 overflow-visible">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
                  Word Breakdown (Right → Left)
                </p>
                <div dir="rtl" className="flex flex-wrap gap-2.5 overflow-visible">
                  {variant.wordBreakdown.map((tok, i) => (
                    <div
                      key={`${tok.id}-${i}`}
                      className="rounded-xl border-2 border-[#1C1917]/25 bg-[#FFFBEB] px-3.5 py-2 text-center overflow-visible"
                    >
                      <p dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg text-[#1C1917]">
                        {scaffolding === 1 ? tok.shahmukhiVoweled : tok.shahmukhiPlain}
                      </p>
                      <p dir="ltr" className="text-xs font-extrabold text-[#0F766E]">
                        {tok.roman}
                      </p>
                      <p dir="ltr" className="text-xs font-semibold text-[#57534E]">
                        {tok.gloss}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cultural & Urdu Contrast Note */}
              <div className="rounded-2xl bg-[#CCFBF1] border-2 border-[#1C1917]/25 p-4 space-y-1 text-sm">
                <p className="font-extrabold text-[#0F766E] flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>Urdu vs. Punjabi Note</span>
                </p>
                <p className="font-semibold text-[#1C1917]">{activePhrase.urduComparison.tip}</p>
                <p className="text-xs font-medium text-[#57534E] pt-1">{activePhrase.culturalNote}</p>
              </div>

              {/* 4-Button FSRS Rating Bar */}
              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold text-[#57534E] text-center">
                  How well did you recall this? (FSRS will schedule the next review)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    type="button"
                    onClick={() => handleGrade(Rating.Again)}
                    className="tactile-btn min-h-[56px] rounded-xl bg-[#FEE2E2] hover:bg-[#FECACA] text-[#B91C1C] py-3 px-3 text-center"
                  >
                    <span className="block text-sm font-extrabold">Again</span>
                    <span className="block text-xs font-mono tabular-nums mt-0.5">
                      {intervals[Rating.Again]}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade(Rating.Hard)}
                    className="tactile-btn min-h-[56px] rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#B45309] py-3 px-3 text-center"
                  >
                    <span className="block text-sm font-extrabold">Hard</span>
                    <span className="block text-xs font-mono tabular-nums mt-0.5">
                      {intervals[Rating.Hard]}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade(Rating.Good)}
                    className="tactile-btn min-h-[56px] rounded-xl bg-[#DCFCE7] hover:bg-[#BBF7D0] text-[#15803D] py-3 px-3 text-center"
                  >
                    <span className="block text-sm font-extrabold">Good</span>
                    <span className="block text-xs font-mono tabular-nums mt-0.5">
                      {intervals[Rating.Good]}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGrade(Rating.Easy)}
                    className="tactile-btn min-h-[56px] rounded-xl bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#0F766E] py-3 px-3 text-center"
                  >
                    <span className="block text-sm font-extrabold">Easy</span>
                    <span className="block text-xs font-mono tabular-nums mt-0.5">
                      {intervals[Rating.Easy]}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};
