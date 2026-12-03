import React from 'react';
import { ScaffoldingStage, TruckArtSticker } from '../../types/learning';

/** Signature Pakistani Truck-Art Phool-Patti Divider */
export const PhoolPattiDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`w-full overflow-hidden py-1.5 ${className}`} aria-hidden="true">
    <svg
      viewBox="0 0 800 32"
      className="w-full h-8 text-[#1C1917]"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <line x1="0" y1="16" x2="800" y2="16" stroke="#1C1917" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.3" />
      {[80, 240, 400, 560, 720].map((cx, i) => (
        <g key={cx} transform={`translate(${cx}, 16)`}>
          <path
            d="M-28 0 Q-18 -8 -10 0 Q-18 8 -28 0 Z"
            fill={i % 2 === 0 ? '#0D9488' : '#EA580C'}
            stroke="#1C1917"
            strokeWidth="1.4"
          />
          <path
            d="M28 0 Q18 -8 10 0 Q18 8 28 0 Z"
            fill={i % 2 === 0 ? '#0D9488' : '#EA580C'}
            stroke="#1C1917"
            strokeWidth="1.4"
          />
          <circle cx="0" cy="0" r="8" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="3.4" fill={i === 2 ? '#DB2777' : '#FFFFFF'} />
        </g>
      ))}
    </svg>
  </div>
);

/** Corner Chamak-Patti & Phool-Patti Motif */
export const PhoolPattiCorner: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 48 48"
    className={`w-9 h-9 shrink-0 ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <path d="M6 42 C6 22, 22 6, 42 6" stroke="#1C1917" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M13 41 C13 27, 27 13, 41 13" stroke="#0D9488" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="16" cy="16" r="6" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.6" />
    <circle cx="16" cy="16" r="2.5" fill="#DB2777" />
  </svg>
);

/** Multani Blue & Marigold Kashi Jharokha Arch Crest */
export const KashiArchCrest: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 112 48"
    className={`w-24 h-10 shrink-0 ${className}`}
    fill="none"
    aria-hidden="true"
  >
    <path
      d="M8 44 C8 26, 26 18, 39 12 C47 8, 52 4, 56 4 C60 4, 65 8, 73 12 C86 18, 104 26, 104 44 Z"
      fill="#0369A1"
      stroke="#1C1917"
      strokeWidth="2.2"
    />
    <path
      d="M20 44 C20 30, 34 22, 45 17 C51 14, 54 11, 56 11 C58 11, 61 14, 67 17 C78 22, 92 30, 92 44 Z"
      fill="#FFFBEB"
      stroke="#1C1917"
      strokeWidth="2"
    />
    <circle cx="56" cy="29" r="7" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.8" />
    <circle cx="56" cy="29" r="3" fill="#DB2777" />
    <circle cx="36" cy="38" r="3" fill="#0D9488" />
    <circle cx="76" cy="38" r="3" fill="#0D9488" />
  </svg>
);

const PALETTE_ACCENTS: Record<
  TruckArtSticker['palette'],
  { headerBand: string; romanText: string; emblemFill: string }
> = {
  marigold: {
    headerBand: 'bg-[#FEF3C7]',
    romanText: 'text-[#C2410C]',
    emblemFill: '#F59E0B',
  },
  peacock: {
    headerBand: 'bg-[#CCFBF1]',
    romanText: 'text-[#0F766E]',
    emblemFill: '#0D9488',
  },
  phulkari: {
    headerBand: 'bg-[#FCE7F3]',
    romanText: 'text-[#BE185D]',
    emblemFill: '#DB2777',
  },
};

export const TruckArtStickerCard: React.FC<{
  sticker: TruckArtSticker;
  unlocked: boolean;
  scaffolding?: ScaffoldingStage;
  mohars?: number;
  unlockCost?: number;
  onUnlockWithMohars?: () => void;
}> = ({
  sticker,
  unlocked,
  scaffolding = 1,
  mohars = 0,
  unlockCost = 40,
  onUnlockWithMohars,
}) => {
  const styles = PALETTE_ACCENTS[sticker.palette];
  const canAfford = mohars >= unlockCost;

  return (
    <div className="tactile-card rounded-2xl overflow-hidden bg-[#FFFFFF]">
      {unlocked && (
        <div className="h-2 w-full truck-art-ribbon border-b border-[#1C1917]" aria-hidden="true" />
      )}

      <div
        className={`${
          unlocked ? styles.headerBand : 'bg-[#F5F5F4]'
        } px-4 py-2.5 border-b border-[#1C1917]/25 flex items-center justify-between gap-2`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" fill="#FFFFFF" stroke="#1C1917" strokeWidth="2" />
            <circle cx="12" cy="12" r="4.2" fill={unlocked ? styles.emblemFill : '#78716C'} />
          </svg>
          <span className="text-sm font-extrabold truncate text-[#1C1917]">
            {sticker.title}
          </span>
        </div>
        <span
          className={`text-xs font-extrabold shrink-0 whitespace-nowrap ${
            unlocked ? 'text-[#15803D]' : 'text-[#57534E]'
          }`}
        >
          {unlocked ? 'Unlocked' : 'Locked'}
        </span>
      </div>

      <div className="p-5 relative">
        <div className="flex items-start justify-between gap-2 sm:gap-3 overflow-visible">
          <PhoolPattiCorner className="opacity-85 hidden md:block" />
          <div className="flex-1 text-center py-2 overflow-visible">
            {unlocked ? (
              <>
                <p
                  dir="rtl"
                  lang="pa-Arab"
                  className="nastaliq-text text-2xl sm:text-[1.7rem] text-[#1C1917] font-normal"
                >
                  {sticker.shahmukhi}
                </p>
                {scaffolding !== 3 && (
                  <p className={`text-sm font-extrabold mt-1 ${styles.romanText}`}>
                    {sticker.roman}
                  </p>
                )}
                <p className="text-sm text-[#1C1917] mt-1.5 font-semibold">
                  “{sticker.english}”
                </p>
              </>
            ) : (
              <div className="py-3 space-y-3">
                <p className="text-sm font-semibold text-[#57534E]">
                  Finish all 3 lessons in this unit—or spend {unlockCost} Mohars to collect this plaque early.
                </p>
                {onUnlockWithMohars && (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={onUnlockWithMohars}
                    className="tactile-tile rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] disabled:opacity-55 min-h-[44px] px-4 py-2 text-xs font-extrabold text-[#1C1917] inline-flex items-center justify-center gap-1.5"
                  >
                    <span>
                      {canAfford
                        ? `Unlock with ${unlockCost} Mohars`
                        : `Need ${unlockCost} Mohars (${mohars} held)`}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
          <PhoolPattiCorner className="opacity-85 -scale-x-100 hidden md:block" />
        </div>

        <div className="mt-4 pt-3 border-t border-[#1C1917]/15 flex items-center justify-between text-xs font-semibold text-[#57534E]">
          <span>{sticker.truckNote}</span>
        </div>
      </div>
    </div>
  );
};
