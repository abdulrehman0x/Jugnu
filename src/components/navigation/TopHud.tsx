import React from 'react';
import {
  Flame,
  Coins,
  LogOut,
  UserCircle2,
  Volume2,
  VolumeX,
  MapPin,
  Layers,
  Languages,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import { playSoftTapFeedback } from '../../lib/soundEffects';

export type AppTab = 'path' | 'review' | 'script' | 'fun';

interface TopHudProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  streakDays: number;
  mohars: number;
  dueCount: number;
  onOpenLeaderboard: () => void;
  onOpenSettings: () => void;
  isSignedIn: boolean;
  userDisplayName: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
  soundMuted: boolean;
  onToggleSoundMuted: () => void;
}

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}> = [
  { id: 'path', label: 'Learn', Icon: MapPin },
  { id: 'review', label: 'Review', Icon: Layers },
  { id: 'script', label: 'Script', Icon: Languages },
  { id: 'fun', label: 'Fun', Icon: Sparkles },
];

export const TopHud: React.FC<TopHudProps> = ({
  activeTab,
  onSelectTab,
  streakDays,
  mohars,
  dueCount,
  onOpenLeaderboard,
  onOpenSettings,
  isSignedIn,
  userDisplayName,
  onOpenAuth,
  onSignOut,
  soundMuted,
  onToggleSoundMuted,
}) => {
  const shortName = userDisplayName ? userDisplayName.split(' ')[0] : 'Account';

  const handleNav = (tab: AppTab) => {
    playSoftTapFeedback('tap', soundMuted);
    onSelectTab(tab);
  };

  return (
    <>
      <div className="w-full px-2 sm:px-6 pt-2.5 sm:pt-5 relative z-20">
        <header className="max-w-5xl mx-auto tactile-card rounded-2xl bg-[#FFFBEB] overflow-hidden">
          <div className="h-1.5 w-full truck-art-ribbon border-b border-[#1C1917]" aria-hidden="true" />

          <div className="px-2 sm:px-5 min-h-[54px] py-1.5 flex items-center justify-between gap-1 sm:gap-4">
            {/* Zone 1: Brand Wordmark */}
            <button
              type="button"
              onClick={() => handleNav('path')}
              aria-label="Jugnu (جُگنو) — Home"
              className="min-h-[44px] shrink-0 flex items-center gap-2 px-1 text-[#1C1917]"
            >
              <span
                dir="rtl"
                lang="pa-Arab"
                className="nastaliq-compact text-xl sm:text-2xl font-bold text-[#1C1917] leading-[1.95] py-0.5 overflow-visible"
              >
                جُگنو
              </span>
              <span className="hidden min-[380px]:inline text-xs sm:text-sm font-black tracking-tight text-[#BE185D]">
                Jugnu
              </span>
            </button>

            {/* Zone 2: Clean 4-Tab Desktop Navigation */}
            <nav
              aria-label="Primary navigation"
              className="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-bold"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => handleNav(item.id)}
                    className={`relative min-h-[44px] px-1 inline-flex items-center whitespace-nowrap shrink-0 transition-colors ${
                      isActive
                        ? 'text-[#BE185D] font-extrabold'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {item.id === 'review' && dueCount > 0 && (
                      <span className="ms-1 text-xs font-mono font-bold tabular-nums text-[#EA580C]">
                        ({dueCount})
                      </span>
                    )}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#DB2777]"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Zone 3: Compact Metrics + Settings + Sound + Account */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  onOpenLeaderboard();
                }}
                className="min-h-[44px] px-1 sm:px-2 rounded-xl hover:bg-[#FEF3C7] flex items-center gap-1 sm:gap-1.5 text-xs sm:text-sm font-extrabold tabular-nums text-[#1C1917] transition-colors"
                title="View Mohar & Daily Streak Leaderboard"
                aria-label={`${streakDays} day streak and ${mohars} Mohars — open leaderboard`}
              >
                <span className="flex items-center gap-0.5 sm:gap-1 whitespace-nowrap">
                  <Flame className="w-4 h-4 text-[#EA580C] shrink-0" aria-hidden="true" />
                  <span>{streakDays}d</span>
                </span>
                <span className="text-[#57534E]/60" aria-hidden="true">·</span>
                <span className="flex items-center gap-0.5 sm:gap-1 whitespace-nowrap">
                  <Coins className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                  <span>{mohars}</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  onOpenSettings();
                }}
                aria-label="Open settings"
                title="Dialect, Script & Streak Freeze Settings"
                className="tactile-tile rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] min-w-[44px] min-h-[44px] px-2 inline-flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#1C1917] shrink-0"
              >
                <SlidersHorizontal className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                <span className="hidden lg:inline">Settings</span>
              </button>

              <button
                type="button"
                onClick={onToggleSoundMuted}
                aria-pressed={soundMuted}
                aria-label={soundMuted ? 'Unmute soft dhol sounds' : 'Mute soft dhol sounds'}
                title={soundMuted ? 'Sound Muted — Tap to Unmute' : 'Soft Dhol On — Tap to Mute'}
                className={`tactile-tile rounded-xl min-w-[44px] min-h-[44px] px-2 inline-flex items-center justify-center shrink-0 transition-colors ${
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

              {isSignedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    onSignOut();
                  }}
                  title={`Signed in as ${shortName} — Sign out`}
                  aria-label={`Sign out (${shortName})`}
                  className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEE2E2] min-w-[44px] min-h-[44px] px-2 sm:px-3 inline-flex items-center justify-center gap-1.5 text-xs font-extrabold text-[#1C1917] whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5 text-[#DC2626] shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    onOpenAuth();
                  }}
                  aria-label="Sign in"
                  className="tactile-btn rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white min-w-[44px] min-h-[44px] px-2 sm:px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-extrabold whitespace-nowrap shrink-0"
                >
                  <UserCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline">Sign In</span>
                </button>
              )}
            </div>
          </div>
        </header>
      </div>

      {/* Fixed Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 border-t-2 border-[#1C1917] bg-[#FFFBEB]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 gap-0.5 px-1.5 py-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.Icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNav(item.id)}
                className={`relative min-h-[46px] py-1 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'text-[#BE185D] bg-[#FCE7F3]'
                    : 'text-[#57534E] hover:text-[#1C1917]'
                }`}
              >
                <span className="relative inline-flex items-center">
                  <Icon className="w-4 h-4" aria-hidden={true} />
                  {item.id === 'review' && dueCount > 0 && (
                    <span className="ms-1 text-xs font-mono font-bold text-[#EA580C] tabular-nums">
                      {dueCount}
                    </span>
                  )}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
