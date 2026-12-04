import React, { useEffect, useId, useState } from 'react';

interface JugnuFireflyProps {
  className?: string;
  calmMode?: boolean;
}

/**
 * Nocturnal Jugnu (firefly) emblem: slender dark beetle body + smoky folded wings +
 * borderless soft radial glowing lantern tail (no stripes, no bee silhouette at 24px).
 */
export const JugnuFirefly: React.FC<JugnuFireflyProps> = ({
  className = 'w-8 h-8',
  calmMode = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const tailGlowId = `jugnu-tail-glow-${uid}`;
  const tailCoreId = `jugnu-tail-core-${uid}`;

  return (
    <svg
      viewBox="0 0 40 40"
      className={`${className} shrink-0 overflow-visible`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={tailGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.92" />
          <stop offset="42%" stopColor="#F59E0B" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={tailCoreId} cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#FFFBEB" stopOpacity="1" />
          <stop offset="55%" stopColor="#FDE047" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g transform="rotate(-24 20 20)">
        {/* Soft borderless ambient lantern aura around tail */}
        <circle
          cx="20"
          cy="28"
          r="10.5"
          fill={`url(#${tailGlowId})`}
          className={calmMode ? '' : 'jugnu-firefly-aura'}
        />

        {/* Delicate dark antennae */}
        <path
          d="M18.4 10.2 Q16.5 6.8 14.5 6.4 M21.6 10.2 Q23.5 6.8 25.5 6.4"
          stroke="#1C1917"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        {/* Slender twilight-tinted upper wings angled softly back */}
        <path
          d="M17.6 14.6 C12 15.6, 8.8 20.5, 11.4 24.4 C13.2 26.2, 16.4 23.6, 17.8 20.2 Z"
          fill="#57534E"
          fillOpacity="0.34"
          stroke="#292524"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M22.4 14.6 C28 15.6, 31.2 20.5, 28.6 24.4 C26.8 26.2, 23.6 23.6, 22.2 20.2 Z"
          fill="#57534E"
          fillOpacity="0.34"
          stroke="#292524"
          strokeWidth="1.15"
          strokeLinejoin="round"
        />

        {/* Dark head & dark elongated wing casing (no yellow-black stripes) */}
        <circle cx="20" cy="11.8" r="2.7" fill="#1C1917" />
        <ellipse cx="20" cy="18.2" rx="3.3" ry="6.2" fill="#1C1917" />
        <path
          d="M20 13.8 L20 23.8"
          stroke="#44403C"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Soft feathered glowing firefly lantern tail */}
        <circle cx="20" cy="26.4" r="4.8" fill={`url(#${tailCoreId})`} />
        <circle cx="20" cy="26.1" r="2.2" fill="#FFFBEB" />
      </g>
    </svg>
  );
};

interface JugnuWordmarkProps {
  calmMode?: boolean;
  size?: 'sm' | 'lg';
}

export const JugnuWordmark: React.FC<JugnuWordmarkProps> = ({
  calmMode = false,
  size = 'lg',
}) => {
  const isSmall = size === 'sm';
  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 overflow-visible">
      <JugnuFirefly
        calmMode={calmMode}
        className={isSmall ? 'w-6 h-6' : 'w-8 h-8 sm:w-9 sm:h-9'}
      />
      <span className="inline-flex items-center gap-2.5 overflow-visible">
        <span
          dir="rtl"
          lang="pa-Arab"
          className={
            isSmall
              ? 'nastaliq-compact text-xl sm:text-2xl font-bold text-[#1C1917] leading-[1.85] py-0.5 overflow-visible'
              : 'nastaliq-compact text-3xl sm:text-4xl font-bold text-[#1C1917] leading-[1.85] pt-1 pb-0.5 overflow-visible'
          }
        >
          جُگنو
        </span>
        <span
          aria-hidden="true"
          className={
            isSmall
              ? 'hidden min-[380px]:inline text-[#44403C]/45 font-bold'
              : 'text-[#44403C]/45 font-bold text-lg'
          }
        >
          ·
        </span>
        <span
          className={
            isSmall
              ? 'hidden min-[380px]:inline text-sm font-black tracking-tight text-[#9D174D] leading-none pt-0.5'
              : 'text-2xl sm:text-3xl font-black tracking-tight text-[#9D174D] leading-none pt-1'
          }
        >
          Jugnu
        </span>
      </span>
    </span>
  );
};

function useTabHidden(): boolean {
  const [tabHidden, setTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return tabHidden;
}

const SOFT_FIREFLIES = [
  {
    id: 'tl',
    posClass: 'top-[12%] left-[4%] sm:left-[7%]',
    driftClass: 'jugnu-drift-a',
    duration: '14s',
    delay: '-3s',
    size: 26,
    mobileVisible: true,
  },
  {
    id: 'tr',
    posClass: 'top-[18%] right-[5%] sm:right-[8%]',
    driftClass: 'jugnu-drift-b',
    duration: '17s',
    delay: '-9s',
    size: 24,
    mobileVisible: true,
  },
  {
    id: 'ml',
    posClass: 'top-[48%] left-[2%] sm:left-[4%]',
    driftClass: 'jugnu-drift-c',
    duration: '19s',
    delay: '-5s',
    size: 22,
    mobileVisible: false,
  },
  {
    id: 'mr',
    posClass: 'top-[54%] right-[2.5%] sm:right-[4.5%]',
    driftClass: 'jugnu-drift-a',
    duration: '16s',
    delay: '-11s',
    size: 24,
    mobileVisible: false,
  },
  {
    id: 'bl',
    posClass: 'bottom-[15%] left-[8%] sm:left-[14%]',
    driftClass: 'jugnu-drift-b',
    duration: '15s',
    delay: '-4s',
    size: 28,
    mobileVisible: false,
  },
  {
    id: 'br',
    posClass: 'bottom-[13%] right-[7%] sm:right-[15%]',
    driftClass: 'jugnu-drift-c',
    duration: '18s',
    delay: '-7s',
    size: 26,
    mobileVisible: true,
  },
];

const SoftGlowingFireflyOrb: React.FC<{ size: number; paused: boolean }> = ({
  size,
  paused,
}) => (
  <span
    style={{ width: size, height: size }}
    className="relative inline-flex items-center justify-center"
  >
    <span
      style={{
        background:
          'radial-gradient(circle, rgba(254, 240, 138, 0.72) 0%, rgba(245, 158, 11, 0.28) 46%, rgba(245, 158, 11, 0) 76%)',
      }}
      className={`absolute inset-0 rounded-full ${paused ? '' : 'jugnu-firefly-aura'}`}
    />
    <span
      style={{
        width: Math.max(4, Math.round(size * 0.24)),
        height: Math.max(4, Math.round(size * 0.24)),
        background:
          'radial-gradient(circle, #FFFBEB 0%, #FDE047 65%, rgba(253, 224, 71, 0) 100%)',
      }}
      className="relative rounded-full"
    />
  </span>
);

/** Subtle soft ambient fireflies used inside the workspace margins */
export const MarginFireflies: React.FC<{ calmMode?: boolean }> = ({
  calmMode = false,
}) => {
  const tabHidden = useTabHidden();
  const paused = calmMode || tabHidden;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {SOFT_FIREFLIES.map((fly) => (
        <div
          key={fly.id}
          style={
            paused
              ? { animationPlayState: 'paused' }
              : { animationDuration: fly.duration, animationDelay: fly.delay }
          }
          className={`absolute ${fly.posClass} ${
            fly.mobileVisible ? 'block' : 'hidden md:block'
          } ${paused ? '' : fly.driftClass}`}
        >
          <SoftGlowingFireflyOrb size={fly.size} paused={paused} />
        </div>
      ))}
    </div>
  );
};

const PhulkariCornerMotif: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <svg
    viewBox="0 0 96 96"
    className={`w-16 h-16 sm:w-24 sm:h-24 ${className}`}
    fill="none"
    aria-hidden="true"
  >
    {/* Phulkari geometric diamond corner stitch */}
    <path
      d="M8 8 L64 8 L8 64 Z"
      stroke="#FDE68A"
      strokeOpacity="0.34"
      strokeWidth="1.5"
    />
    <polygon
      points="18,18 34,18 18,34"
      fill="#F59E0B"
      fillOpacity="0.3"
      stroke="#FDE68A"
      strokeOpacity="0.45"
      strokeWidth="1"
    />
    <polygon
      points="38,14 48,24 38,34 28,24"
      fill="#DB2777"
      fillOpacity="0.32"
      stroke="#FBCFE8"
      strokeOpacity="0.5"
      strokeWidth="1.2"
    />
    <polygon
      points="14,38 24,28 34,38 24,48"
      fill="#0D9488"
      fillOpacity="0.32"
      stroke="#99F6E4"
      strokeOpacity="0.5"
      strokeWidth="1.2"
    />
    <circle cx="56" cy="18" r="2.2" fill="#FDE047" fillOpacity="0.55" />
    <circle cx="18" cy="56" r="2.2" fill="#FDE047" fillOpacity="0.55" />
  </svg>
);

/**
 * Default Dusk Landing Scene: twilight sky, slow sun horizon glow, layered Potohar/Margalla hills,
 * swaying bottom wheat silhouettes, 2 drifting kites, delicate Phulkari corners, and soft glowing fireflies.
 */
export const DuskLandingScene: React.FC<{ calmMode?: boolean }> = ({
  calmMode = false,
}) => {
  const tabHidden = useTabHidden();
  const paused = calmMode || tabHidden;

  return (
    <div
      aria-hidden="true"
      style={{
        background:
          'linear-gradient(180deg, #161024 0%, #241938 28%, #422446 54%, #7A3B47 76%, #BD6B48 91%, #DF9155 100%)',
      }}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Horizon Dusk Glow */}
      <div
        style={{
          background:
            'radial-gradient(ellipse at 50% 78%, rgba(253, 224, 71, 0.24) 0%, rgba(245, 158, 11, 0.14) 36%, rgba(185, 104, 70, 0) 70%)',
          animationPlayState: paused ? 'paused' : 'running',
        }}
        className={`absolute inset-x-0 bottom-[10%] h-[52vh] ${
          paused ? '' : 'jugnu-sunset-glow'
        }`}
      />

      {/* Delicate Phulkari Corners (kept clear on <640px) */}
      <PhulkariCornerMotif className="hidden sm:block absolute top-2 left-2 opacity-85" />
      <PhulkariCornerMotif className="hidden sm:block absolute top-2 right-2 -scale-x-100 opacity-85" />
      <PhulkariCornerMotif className="hidden md:block absolute bottom-2 left-2 -scale-y-100 opacity-75" />
      <PhulkariCornerMotif className="hidden md:block absolute bottom-2 right-2 -scale-100 opacity-75" />

      {/* 2 Slow Drifting Paper Kites (Patang) */}
      <div
        style={
          paused
            ? { animationPlayState: 'paused' }
            : { animationDuration: '46s', animationDelay: '-12s' }
        }
        className={`absolute top-[9%] left-[12%] sm:left-[18%] opacity-75 ${
          paused ? '' : 'jugnu-kite-drift'
        }`}
      >
        <svg viewBox="0 0 48 64" className="w-9 h-12" fill="none">
          <polygon
            points="24,4 42,20 24,38 6,20"
            fill="#EA580C"
            fillOpacity="0.65"
            stroke="#FEF3C7"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <path d="M24 4 L24 38 M6 20 Q24 14 42 20" stroke="#FEF3C7" strokeOpacity="0.4" strokeWidth="1" />
          <path d="M24 38 L19 48 L29 48 Z" fill="#F59E0B" fillOpacity="0.65" />
          <path d="M24 48 Q20 56 26 62" stroke="#FEF3C7" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      </div>

      <div
        style={
          paused
            ? { animationPlayState: 'paused' }
            : { animationDuration: '58s', animationDelay: '-28s' }
        }
        className={`hidden md:block absolute top-[14%] right-[16%] opacity-70 ${
          paused ? '' : 'jugnu-kite-drift'
        }`}
      >
        <svg viewBox="0 0 48 64" className="w-8 h-11" fill="none">
          <polygon
            points="24,4 40,19 24,36 8,19"
            fill="#DB2777"
            fillOpacity="0.6"
            stroke="#FEF3C7"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          <path d="M24 4 L24 36 M8 19 Q24 13 40 19" stroke="#FEF3C7" strokeOpacity="0.4" strokeWidth="1" />
          <path d="M24 36 L20 45 L28 45 Z" fill="#0D9488" fillOpacity="0.65" />
          <path d="M24 45 Q28 53 22 60" stroke="#FEF3C7" strokeOpacity="0.35" strokeWidth="1" />
        </svg>
      </div>

      {/* Layered Dusk Hills + Bottom Edge Swaying Wheat */}
      <svg
        viewBox="0 0 1440 280"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-[26vh] min-h-[150px] max-h-[260px]"
        fill="none"
      >
        {/* Distant Soft Ridge */}
        <path
          d="M0 190 Q210 118 430 156 T920 144 T1440 172 L1440 280 L0 280 Z"
          fill="#2A1A32"
          fillOpacity="0.88"
        />
        {/* Closer Potohar Ridge */}
        <path
          d="M0 220 Q280 165 560 202 T1120 188 T1440 214 L1440 280 L0 280 Z"
          fill="#1A1120"
        />
        {/* Bottom Wheat Field Silhouette & Gentle Swaying Stalks */}
        <g stroke="#140D18" strokeLinecap="round">
          {[40, 120, 210, 320, 440, 580, 720, 860, 1000, 1140, 1270, 1380].map(
            (x, idx) => (
              <g
                key={x}
                className={
                  paused
                    ? ''
                    : idx % 2 === 0
                      ? 'jugnu-wheat-sway-a'
                      : 'jugnu-wheat-sway-b'
                }
              >
                <path
                  d={`M${x} 280 Q${x + (idx % 2 === 0 ? 6 : -6)} 238 ${x + (idx % 2 === 0 ? 10 : -10)} 206`}
                  stroke="#140D18"
                  strokeWidth="2.4"
                />
                <ellipse
                  cx={x + (idx % 2 === 0 ? 11 : -11)}
                  cy="202"
                  rx="3.2"
                  ry="9.5"
                  fill="#D97706"
                  fillOpacity="0.38"
                  stroke="#140D18"
                  strokeWidth="1.2"
                />
                <path
                  d={`M${x + 14} 280 Q${x + 18} 248 ${x + 21} 222`}
                  stroke="#140D18"
                  strokeWidth="2"
                />
                <ellipse
                  cx={x + 21}
                  cy="219"
                  rx="2.6"
                  ry="7.5"
                  fill="#F59E0B"
                  fillOpacity="0.3"
                  stroke="#140D18"
                  strokeWidth="1"
                />
              </g>
            )
          )}
        </g>
        <rect x="0" y="256" width="1440" height="24" fill="#120C16" />
      </svg>

      {/* Soft Glowing Ambient Fireflies with Slow Drift */}
      {SOFT_FIREFLIES.map((fly) => (
        <div
          key={fly.id}
          style={
            paused
              ? { animationPlayState: 'paused' }
              : { animationDuration: fly.duration, animationDelay: fly.delay }
          }
          className={`absolute ${fly.posClass} ${
            fly.mobileVisible ? 'block' : 'hidden md:block'
          } ${paused ? '' : fly.driftClass}`}
        >
          <SoftGlowingFireflyOrb size={fly.size} paused={paused} />
        </div>
      ))}
    </div>
  );
};
