import React, { lazy, Suspense } from 'react';
import { ShieldAlert, Smile, Trophy, Award } from 'lucide-react';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import { FeedbackPersona } from '../../lib/personaFeedbackEngine';
import { playSoftTapFeedback } from '../../lib/soundEffects';

export type FunSubTab = 'police' | 'culture' | 'ranks' | 'stickers';

const UrduPoliceChallenge = lazy(() =>
  import('../police/UrduPoliceChallenge').then((m) => ({
    default: m.UrduPoliceChallenge,
  }))
);
const PunjabiHumorHub = lazy(() =>
  import('../culture/PunjabiHumorHub').then((m) => ({
    default: m.PunjabiHumorHub,
  }))
);
const MoharLeaderboard = lazy(() =>
  import('../leaderboard/MoharLeaderboard').then((m) => ({
    default: m.MoharLeaderboard,
  }))
);
const StickerGallery = lazy(() =>
  import('../stickers/StickerGallery').then((m) => ({
    default: m.StickerGallery,
  }))
);

interface FunHubProps {
  activeSubTab: FunSubTab;
  onSelectSubTab: (sub: FunSubTab) => void;
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  persona: FeedbackPersona;
  soundMuted: boolean;
  onChangePersona: (p: FeedbackPersona) => void;
  onEarnMohars: (amount: number) => void;
  onAddPhraseToDeck: (phraseId: string) => void;
  currentUserUid: string | null;
  currentUserVerified: boolean;
  currentDisplayName: string | null;
  mohars: number;
  streakDays: number;
  unlockedStickers: string[];
  onUnlockStickerWithMohars: (stickerId: string) => boolean;
  onOpenAuth: () => void;
  onJumpToLessons: () => void;
}

const SUB_TABS: Array<{
  id: FunSubTab;
  label: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'police', label: 'Urdu Police', Icon: ShieldAlert },
  { id: 'culture', label: 'Chaah & Wit', Icon: Smile },
  { id: 'ranks', label: 'Leaderboard', Icon: Trophy },
  { id: 'stickers', label: 'Stickers', Icon: Award },
];

const SubFallback = () => (
  <div className="py-10 flex items-center justify-center">
    <div className="tactile-card rounded-2xl px-6 py-4 bg-[#FFFBEB] text-center space-y-1">
      <p dir="rtl" lang="pa-Arab" className="nastaliq-compact text-xl text-[#BE185D]">
        تیاری ہو رہی اے...
      </p>
      <p className="text-xs font-extrabold text-[#1C1917]">Loading activity...</p>
    </div>
  </div>
);

export const FunHub: React.FC<FunHubProps> = ({
  activeSubTab,
  onSelectSubTab,
  dialect,
  scaffolding,
  persona,
  soundMuted,
  onChangePersona,
  onEarnMohars,
  onAddPhraseToDeck,
  currentUserUid,
  currentUserVerified,
  currentDisplayName,
  mohars,
  streakDays,
  unlockedStickers,
  onUnlockStickerWithMohars,
  onOpenAuth,
  onJumpToLessons,
}) => {
  return (
    <div className="space-y-6">
      {/* Grouped Secondary Section Bar */}
      <div
        role="tablist"
        aria-label="Fun & Community activities"
        className="tactile-card rounded-2xl p-2 bg-[#FFFFFF] grid grid-cols-2 sm:grid-cols-4 gap-2"
      >
        {SUB_TABS.map(({ id, label, Icon }) => {
          const isSelected = activeSubTab === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                onSelectSubTab(id);
              }}
              className={`min-h-[46px] px-3 py-2 rounded-xl border-2 border-[#1C1917] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                isSelected
                  ? 'bg-[#0F766E] text-white'
                  : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden={true} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <Suspense fallback={<SubFallback />}>
        {activeSubTab === 'police' && (
          <UrduPoliceChallenge
            dialect={dialect}
            scaffolding={scaffolding}
            persona={persona}
            soundMuted={soundMuted}
            onChangePersona={onChangePersona}
            onEarnMohars={onEarnMohars}
          />
        )}

        {activeSubTab === 'culture' && (
          <PunjabiHumorHub
            dialect={dialect}
            scaffolding={scaffolding}
            soundMuted={soundMuted}
            onAddPhraseToDeck={onAddPhraseToDeck}
          />
        )}

        {activeSubTab === 'ranks' && (
          <MoharLeaderboard
            currentUserUid={currentUserUid}
            currentUserVerified={currentUserVerified}
            currentDisplayName={currentDisplayName}
            localMohars={mohars}
            localStreakDays={streakDays}
            scaffolding={scaffolding}
            soundMuted={soundMuted}
            onOpenAuth={onOpenAuth}
            onJumpToLessons={onJumpToLessons}
          />
        )}

        {activeSubTab === 'stickers' && (
          <StickerGallery
            unlockedStickers={unlockedStickers}
            mohars={mohars}
            dialect={dialect}
            scaffolding={scaffolding}
            soundMuted={soundMuted}
            onUnlockStickerWithMohars={onUnlockStickerWithMohars}
          />
        )}
      </Suspense>
    </div>
  );
};
