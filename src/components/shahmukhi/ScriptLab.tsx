import React, { useState } from 'react';
import { SHAHMUKHI_ALPHABET } from '../../data/shahmukhiAlphabet';
import { ScaffoldingStage, ShahmukhiLetter } from '../../types/learning';
import { PhoolPattiDivider } from '../heritage/TruckArtFrame';
import { NastaliqText } from './NastaliqText';
import { playSoftTapFeedback } from '../../lib/soundEffects';

export const ScriptLab: React.FC<{
  scaffolding?: ScaffoldingStage;
  soundMuted?: boolean;
}> = ({ scaffolding = 1, soundMuted = false }) => {
  const [filterSpecial, setFilterSpecial] = useState<'all' | 'punjabi'>('all');
  const [selectedLetter, setSelectedLetter] = useState<ShahmukhiLetter>(
    SHAHMUKHI_ALPHABET[0]
  );

  const visibleLetters =
    filterSpecial === 'punjabi'
      ? SHAHMUKHI_ALPHABET.filter((l) => l.isPunjabiSpecial)
      : SHAHMUKHI_ALPHABET;

  return (
    <div className="space-y-6">
      {/* Header & Filter */}
      <div className="tactile-card rounded-3xl bg-[#FFFFFF] overflow-hidden">
        <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
              Noto Nastaliq Urdu Studio
            </p>
            <h2 className="text-2xl sm:text-3xl font-black text-[#1C1917]">
              Pakistani Shahmukhi Akhar
            </h2>
            <p className="text-sm text-[#57534E] mt-1">
              Inspect isolated, initial, medial, and final shapes—including Punjabi’s signature{' '}
              <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg text-[#BE185D] px-0.5">
                ݨ
              </span>
              ,{' '}
              <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg text-[#BE185D] px-0.5">
                ڻ
              </span>
              , and{' '}
              <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg text-[#BE185D] px-0.5">
                ݪ
              </span>
              .
            </p>
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-xl bg-[#FEF3C7] border-2 border-[#1C1917] shrink-0 gap-1">
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                setFilterSpecial('all');
              }}
              className={`px-3.5 min-h-[44px] rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                filterSpecial === 'all' ? 'bg-[#1C1917] text-white' : 'text-[#1C1917] hover:bg-[#FDE68A]'
              }`}
            >
              All Key Letters ({SHAHMUKHI_ALPHABET.length})
            </button>
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                setFilterSpecial('punjabi');
              }}
              className={`px-3.5 min-h-[44px] rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                filterSpecial === 'punjabi' ? 'bg-[#DB2777] text-white' : 'text-[#1C1917] hover:bg-[#FDE68A]'
              }`}
            >
              Punjabi Special
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Letter Grid + Detailed Positional Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
          {visibleLetters.map((letter) => {
            const isSelected = selectedLetter.id === letter.id;
            return (
              <button
                key={letter.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  setSelectedLetter(letter);
                }}
                className={`tactile-btn rounded-2xl p-4 min-h-[124px] text-center flex flex-col items-center justify-center gap-1 overflow-visible ${
                  isSelected
                    ? 'bg-[#FEF3C7] ring-2 ring-[#DB2777]'
                    : 'bg-[#FFFFFF] hover:bg-[#FFFBEB]'
                }`}
              >
                <span
                  dir="rtl"
                  lang="pa-Arab"
                  className="nastaliq-text text-4xl text-[#1C1917]"
                >
                  {letter.char}
                </span>
                <span className="text-sm font-extrabold text-[#1C1917]">
                  {letter.name}
                </span>
                <span className="text-xs font-bold text-[#57534E]">
                  {letter.romanSound}
                </span>
                {letter.isPunjabiSpecial && (
                  <span className="text-xs font-extrabold text-[#BE185D]">
                    Punjabi-Specific
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Detailed Positional Inspector */}
        <div className="lg:col-span-5 tactile-card rounded-3xl bg-[#FFFBEB] overflow-hidden lg:sticky lg:top-24">
          <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[#1C1917]/15 pb-4 gap-3 overflow-visible">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                  Letter Inspector
                </p>
                <h3 className="text-2xl font-black text-[#1C1917]">
                  {selectedLetter.name}
                </h3>
                <p className="text-sm font-bold text-[#57534E]">
                  Sound: {selectedLetter.romanSound}
                </p>
              </div>
              <div className="w-24 h-24 rounded-2xl bg-[#FFFFFF] border-2 border-[#1C1917] flex items-center justify-center overflow-visible shrink-0">
                <span dir="rtl" lang="pa-Arab" className="nastaliq-text text-4xl text-[#1C1917]">
                  {selectedLetter.char}
                </span>
              </div>
            </div>

            <p className="text-sm text-[#1C1917] leading-relaxed bg-[#FFFFFF] rounded-xl p-3.5 border border-[#1C1917]/15">
              <span className="font-extrabold text-[#BE185D]">Nuqta &amp; Shape Clue: </span>
              {selectedLetter.nuqtaHint}
            </p>

            {/* 4 Positional Forms */}
            <div className="space-y-2 overflow-visible">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
                Positional Joining Forms
              </p>
              <div className="grid grid-cols-4 gap-2 text-center overflow-visible">
                {(
                  [
                    ['Final', selectedLetter.forms.final],
                    ['Medial', selectedLetter.forms.medial],
                    ['Initial', selectedLetter.forms.initial],
                    ['Isolated', selectedLetter.forms.isolated],
                  ] as const
                ).map(([label, glyph]) => (
                  <div
                    key={label}
                    className="rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] py-3.5 px-2 overflow-visible"
                  >
                    <p dir="rtl" lang="pa-Arab" className="nastaliq-compact text-2xl text-[#1C1917]">
                      {glyph}
                    </p>
                    <p className="text-xs font-extrabold text-[#57534E] mt-1">{label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Example Word */}
            <div className="rounded-xl bg-[#CCFBF1] border-2 border-[#1C1917] p-4 flex items-center justify-between gap-4 overflow-visible">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                  Example Word
                </p>
                {scaffolding !== 3 && (
                  <p className="text-base font-extrabold text-[#1C1917]">
                    {selectedLetter.exampleWord.roman}
                  </p>
                )}
                <p className="text-xs font-bold text-[#57534E]">
                  Meaning: {selectedLetter.exampleWord.english}
                </p>
              </div>
              <NastaliqText
                voweled={selectedLetter.exampleWord.voweled}
                plain={selectedLetter.exampleWord.plain}
                scaffolding={scaffolding}
                size="lg"
                hideRoman
                align="end"
                className="px-2"
              />
            </div>
          </div>
        </div>
      </div>

      <PhoolPattiDivider />
    </div>
  );
};
