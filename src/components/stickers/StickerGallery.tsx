import React, { useState } from 'react';
import { ALL_PHRASES, UNITS } from '../../data/curriculum';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import { TruckArtStickerCard, PhoolPattiDivider } from '../heritage/TruckArtFrame';
import { NastaliqText } from '../shahmukhi/NastaliqText';
import { playSoftTapFeedback } from '../../lib/soundEffects';
import { STICKER_UNLOCK_COST } from '../../lib/fsrsRepository';

interface StickerGalleryProps {
  unlockedStickers: string[];
  mohars: number;
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  soundMuted?: boolean;
  onUnlockStickerWithMohars: (stickerId: string) => boolean;
}

const ACCENT_PHRASE_STYLES: Record<'marigold' | 'peacock' | 'phulkari', { bg: string; tag: string }> = {
  marigold: {
    bg: 'bg-[#FFFBEB]',
    tag: 'text-[#EA580C]',
  },
  peacock: {
    bg: 'bg-[#F0FDFA]',
    tag: 'text-[#0F766E]',
  },
  phulkari: {
    bg: 'bg-[#FDF2F8]',
    tag: 'text-[#BE185D]',
  },
};

const UNIT_ACCENT_MAP: Record<string, 'marigold' | 'peacock' | 'phulkari'> = Object.fromEntries(
  UNITS.map((u) => [u.id, u.accentColor])
);

export const StickerGallery: React.FC<StickerGalleryProps> = ({
  unlockedStickers,
  mohars,
  dialect,
  scaffolding,
  soundMuted = false,
  onUnlockStickerWithMohars,
}) => {
  const [unitFilter, setUnitFilter] = useState<string>('all');
  const [unlockNotice, setUnlockNotice] = useState<string | null>(null);

  const filteredPhrases =
    unitFilter === 'all'
      ? ALL_PHRASES
      : ALL_PHRASES.filter((p) => p.unitId === unitFilter);

  const handleUnlockSticker = (stickerId: string, title: string) => {
    playSoftTapFeedback('tap', soundMuted);
    const unlocked = onUnlockStickerWithMohars(stickerId);
    if (unlocked) {
      setUnlockNotice(`Unlocked “${title}” plaque for ${STICKER_UNLOCK_COST} Mohars!`);
      window.setTimeout(() => setUnlockNotice(null), 3200);
    }
  };

  return (
    <div className="space-y-8">
      {/* Truck-Art Poetry Plaques */}
      <section className="space-y-4">
        <div className="tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF]">
          <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
          <div className="p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
                GT Road Collector Plaques · <span className="font-mono">{mohars}</span> Mohars Held
              </p>
              <h2 className="text-2xl font-black text-[#1C1917]">
                Truck-Art Bumper Poetry ({unlockedStickers.length}/{UNITS.length})
              </h2>
            </div>
            <p className="text-xs font-bold text-[#57534E]">
              Finish all 3 lessons in a unit—or spend {STICKER_UNLOCK_COST} Mohars to unlock any plaque right away.
            </p>
          </div>
        </div>

        {unlockNotice && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border-2 border-[#16A34A] bg-[#DCFCE7] px-4 py-2.5 text-xs font-extrabold text-[#15803D]"
          >
            {unlockNotice}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {UNITS.map((unit) => (
            <TruckArtStickerCard
              key={unit.sticker.id}
              sticker={unit.sticker}
              unlocked={unlockedStickers.includes(unit.sticker.id)}
              scaffolding={scaffolding}
              mohars={mohars}
              unlockCost={STICKER_UNLOCK_COST}
              onUnlockWithMohars={() =>
                handleUnlockSticker(unit.sticker.id, unit.sticker.title)
              }
            />
          ))}
        </div>
      </section>

      <PhoolPattiDivider />

      {/* Complete Pakistani Punjabi Phrasebook */}
      <section className="space-y-4">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
              Complete 36-Lesson Cultural Lexicon
            </p>
            <h2 className="text-2xl font-black text-[#1C1917]">
              Pakistani Punjabi Phrasebook ({filteredPhrases.length} phrases)
            </h2>
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-2xl bg-[#FEF3C7] border-2 border-[#1C1917] gap-1 self-start">
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                setUnitFilter('all');
              }}
              className={`px-3 min-h-[44px] rounded-xl text-xs font-extrabold ${
                unitFilter === 'all' ? 'bg-[#0F766E] text-white' : 'text-[#1C1917] hover:bg-[#FFFFFF]'
              }`}
            >
              All ({ALL_PHRASES.length})
            </button>
            {UNITS.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  setUnitFilter(u.id);
                }}
                className={`px-3 min-h-[44px] rounded-xl text-xs font-extrabold ${
                  unitFilter === u.id ? 'bg-[#0F766E] text-white' : 'text-[#1C1917] hover:bg-[#FFFFFF]'
                }`}
              >
                Unit {u.order}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPhrases.map((phrase) => {
            const variant = dialect === 'majhi' ? phrase.majhi : phrase.pothohari;
            const accent = UNIT_ACCENT_MAP[phrase.unitId] ?? 'marigold';
            const style = ACCENT_PHRASE_STYLES[accent];
            return (
              <div
                key={phrase.id}
                className={`tactile-card rounded-2xl p-5 ${style.bg} flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
                    <span className="text-[#1C1917]">{phrase.english}</span>
                    <span className={`${style.tag} shrink-0 ms-2`}>
                      {phrase.register === 'formal'
                        ? 'Formal'
                        : phrase.register === 'casual'
                        ? 'Casual'
                        : 'Universal'}
                    </span>
                  </div>

                  <NastaliqText
                    voweled={variant.shahmukhiVoweled}
                    plain={variant.shahmukhiPlain}
                    roman={variant.roman}
                    scaffolding={scaffolding}
                    size="md"
                  />
                </div>

                <div className="pt-2.5 border-t border-[#1C1917]/15 text-xs text-[#57534E]">
                  <span className="font-extrabold text-[#1C1917]">Urdu contrast: </span>
                  {phrase.urduComparison.tip}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
