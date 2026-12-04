import React, { useEffect, useId, useState } from 'react';

interface JugnuFireflyProps {
  className?: string;
  calmMode?: boolean;
  variant?: 'card' | 'sky';
}

/**
 * Nocturnal Jugnu (firefly) emblem: slender dark beetle body + smoky folded wings +
 * soft radial glowing lantern tail (no stripes, clear firefly silhouette).
 */
export const JugnuFirefly: React.FC<JugnuFireflyProps> = ({
  className = 'w-10 h-10',
  calmMode = false,
  variant = 'card',
}) => {
  const uid = useId().replace(/:/g, '');
  const tailGlowId = `jugnu-tail-glow-${uid}`;
  const tailCoreId = `jugnu-tail-core-${uid}`;
  const isSky = variant === 'sky';

  return (
    <svg
      viewBox="0 0 40 40"
      className={`${className} shrink-0 overflow-visible ${
        calmMode ? '' : 'jugnu-firefly-float'
      }`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={tailGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity={isSky ? '1' : '0.95'} />
          <stop offset="40%" stopColor="#F59E0B" stopOpacity={isSky ? '0.68' : '0.52'} />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={tailCoreId} cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#FFFBEB" stopOpacity="1" />
          <stop offset="52%" stopColor="#FDE047" stopOpacity="0.96" />
          <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g transform="rotate(-24 20 20)">
        {/* Soft borderless ambient lantern aura around tail */}
        <circle
          cx="20"
          cy="28.2"
          r={isSky ? 14 : 12}
          fill={`url(#${tailGlowId})`}
          className={calmMode ? '' : 'jugnu-firefly-aura'}
        />

        {/* Delicate antennae */}
        <path
          d="M18.4 10.2 Q16.5 6.8 14.5 6.4 M21.6 10.2 Q23.5 6.8 25.5 6.4"
          stroke={isSky ? '#FDE68A' : '#1C1917'}
          strokeWidth="1.45"
          strokeLinecap="round"
        />

        {/* Slender twilight-tinted upper wings angled softly back */}
        <path
          d="M17.6 14.6 C12 15.6, 8.8 20.5, 11.4 24.4 C13.2 26.2, 16.4 23.6, 17.8 20.2 Z"
          fill={isSky ? '#E7E5E4' : '#57534E'}
          fillOpacity={isSky ? '0.32' : '0.34'}
          stroke={isSky ? '#FEF3C7' : '#292524'}
          strokeOpacity={isSky ? '0.78' : '1'}
          strokeWidth="1.15"
          strokeLinejoin="round"
        />
        <path
          d="M22.4 14.6 C28 15.6, 31.2 20.5, 28.6 24.4 C26.8 26.2, 23.6 23.6, 22.2 20.2 Z"
          fill={isSky ? '#E7E5E4' : '#57534E'}
          fillOpacity={isSky ? '0.32' : '0.34'}
          stroke={isSky ? '#FEF3C7' : '#292524'}
          strokeOpacity={isSky ? '0.78' : '1'}
          strokeWidth="1.15"
          strokeLinejoin="round"
        />

        {/* Dark head & dark elongated wing casing */}
        <circle
          cx="20"
          cy="11.8"
          r="2.7"
          fill="#1C1917"
          stroke={isSky ? '#FEF3C7' : 'none'}
          strokeOpacity={isSky ? '0.72' : undefined}
          strokeWidth={isSky ? '0.9' : undefined}
        />
        <ellipse
          cx="20"
          cy="18.2"
          rx="3.3"
          ry="6.2"
          fill="#1C1917"
          stroke={isSky ? '#FEF3C7' : 'none'}
          strokeOpacity={isSky ? '0.72' : undefined}
          strokeWidth={isSky ? '0.9' : undefined}
        />
        <path
          d="M20 13.8 L20 23.8"
          stroke={isSky ? '#FDE68A' : '#44403C'}
          strokeOpacity={isSky ? '0.58' : '1'}
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Soft feathered glowing firefly lantern tail */}
        <circle cx="20" cy="26.5" r={isSky ? 6.4 : 5.6} fill={`url(#${tailCoreId})`} />
        <circle cx="20" cy="26.2" r="2.6" fill="#FFFBEB" />
      </g>
    </svg>
  );
};

interface JugnuWordmarkProps {
  calmMode?: boolean;
  size?: 'sm' | 'lg';
  variant?: 'card' | 'sky';
}

export const JugnuWordmark: React.FC<JugnuWordmarkProps> = ({
  calmMode = false,
  size = 'lg',
  variant = 'card',
}) => {
  const isSmall = size === 'sm';
  const isSky = variant === 'sky';

  return (
    <span className="inline-flex items-center gap-2.5 sm:gap-3.5 overflow-visible">
      <JugnuFirefly
        calmMode={calmMode}
        variant={variant}
        className={
          isSmall
            ? 'w-7 h-7 sm:w-8 sm:h-8'
            : isSky
              ? 'w-12 h-12 sm:w-14 sm:h-14'
              : 'w-11 h-11 sm:w-12 sm:h-12'
        }
      />
      <span className="inline-flex items-center gap-3 overflow-visible">
        <span
          dir="rtl"
          lang="pa-Arab"
          style={
            isSky
              ? {
                  textShadow:
                    '0 0 26px rgba(253, 224, 71, 0.42), 0 2px 10px rgba(18, 11, 24, 0.85)',
                }
              : undefined
          }
          className={
            isSmall
              ? 'nastaliq-compact text-xl sm:text-2xl font-bold text-[#1C1917] leading-[1.85] py-0.5 overflow-visible'
              : isSky
                ? 'nastaliq-compact text-4xl sm:text-5xl font-bold text-[#FFFBEB] leading-[1.85] py-0 overflow-visible'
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
              : isSky
                ? 'text-[#FEF3C7]/60 font-bold text-xl sm:text-2xl'
                : 'text-[#44403C]/45 font-bold text-lg'
          }
        >
          ·
        </span>
        <span
          style={
            isSky
              ? { textShadow: '0 2px 12px rgba(18, 11, 24, 0.85)' }
              : undefined
          }
          className={
            isSmall
              ? 'hidden min-[380px]:inline text-sm font-black tracking-tight text-[#9D174D] leading-none pt-0.5'
              : isSky
                ? 'text-2xl sm:text-4xl font-black tracking-tight text-[#FDE68A] leading-none pt-1'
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
    posClass: 'top-[13%] left-[3%] sm:left-[6%]',
    driftClass: 'jugnu-drift-a',
    duration: '6.2s',
    delay: '-1.5s',
    size: 32,
    mobileVisible: true,
  },
  {
    id: 'tr',
    posClass: 'top-[19%] right-[4%] sm:right-[7%]',
    driftClass: 'jugnu-drift-b',
    duration: '7.4s',
    delay: '-3.5s',
    size: 30,
    mobileVisible: true,
  },
  {
    id: 'ml',
    posClass: 'top-[48%] left-[2%] sm:left-[4%]',
    driftClass: 'jugnu-drift-c',
    duration: '8.2s',
    delay: '-2.5s',
    size: 28,
    mobileVisible: false,
  },
  {
    id: 'mr',
    posClass: 'top-[54%] right-[2%] sm:right-[4%]',
    driftClass: 'jugnu-drift-a',
    duration: '6.8s',
    delay: '-4.2s',
    size: 30,
    mobileVisible: false,
  },
  {
    id: 'bl',
    posClass: 'bottom-[17%] left-[5%] sm:left-[10%]',
    driftClass: 'jugnu-drift-b',
    duration: '7s',
    delay: '-1.8s',
    size: 34,
    mobileVisible: false,
  },
  {
    id: 'br',
    posClass: 'bottom-[16%] right-[5%] sm:right-[10%]',
    driftClass: 'jugnu-drift-c',
    duration: '7.8s',
    delay: '-3s',
    size: 32,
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
          'radial-gradient(circle, rgba(254, 240, 138, 0.78) 0%, rgba(245, 158, 11, 0.3) 48%, rgba(245, 158, 11, 0) 78%)',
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

/**
 * Phulkari embroidery corner capped strictly to the side gutter between viewport edge and cards,
 * fading softly out before reaching the cards at all viewport widths.
 */
const PhulkariCornerMotif: React.FC<{
  className?: string;
  paused?: boolean;
  delay?: string;
}> = ({ className = '', paused = false, delay = '0s' }) => {
  const uid = useId().replace(/:/g, '');
  const shimmerId = `phulkari-shimmer-${uid}`;

  return (
    <svg
      viewBox="0 0 220 220"
      className={`jugnu-phulkari-corner ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={shimmerId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.65" />
          <stop offset="45%" stopColor="#F59E0B" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#F472B6" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Outer triangular embroidery framing */}
      <path
        d="M0 0 L196 0 L0 196 Z"
        fill={`url(#${shimmerId})`}
        fillOpacity="0.16"
        stroke="#FDE68A"
        strokeOpacity="0.34"
        strokeWidth="1.6"
      />
      <path
        d="M12 12 L152 12 L12 152 Z"
        stroke="#FDE68A"
        strokeOpacity="0.24"
        strokeWidth="1.2"
        strokeDasharray="6 5"
      />

      {/* Phulkari Bagh stepped diamonds */}
      <polygon
        points="16,16 48,16 16,48"
        fill="#F59E0B"
        fillOpacity="0.34"
        stroke="#FEF3C7"
        strokeOpacity="0.52"
        strokeWidth="1.3"
      />
      <polygon
        points="68,14 88,34 68,54 48,34"
        fill="#DB2777"
        fillOpacity="0.34"
        stroke="#FBCFE8"
        strokeOpacity="0.52"
        strokeWidth="1.3"
      />
      <polygon
        points="34,48 54,68 34,88 14,68"
        fill="#0D9488"
        fillOpacity="0.34"
        stroke="#99F6E4"
        strokeOpacity="0.52"
        strokeWidth="1.3"
      />
      <polygon
        points="116,16 132,32 116,48 100,32"
        fill="#F59E0B"
        fillOpacity="0.3"
        stroke="#FDE68A"
        strokeOpacity="0.48"
        strokeWidth="1.2"
      />
      <polygon
        points="32,100 48,116 32,132 16,116"
        fill="#F59E0B"
        fillOpacity="0.3"
        stroke="#FDE68A"
        strokeOpacity="0.48"
        strokeWidth="1.2"
      />
      <polygon
        points="76,58 90,72 76,86 62,72"
        fill="#F59E0B"
        fillOpacity="0.28"
        stroke="#FEF3C7"
        strokeOpacity="0.42"
        strokeWidth="1.2"
      />

      {/* Slow diagonal shimmer accents */}
      <g
        style={paused ? { animationPlayState: 'paused' } : { animationDelay: delay }}
        className={paused ? '' : 'jugnu-phulkari-shimmer'}
      >
        <path
          d="M28 84 L84 28 M24 128 L128 24 M110 56 L56 110"
          stroke="#FEF08A"
          strokeOpacity="0.45"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="68" cy="34" r="3" fill="#FEF08A" fillOpacity="0.72" />
        <circle cx="34" cy="68" r="3" fill="#FEF08A" fillOpacity="0.72" />
        <circle cx="152" cy="24" r="2.8" fill="#FDE047" fillOpacity="0.65" />
        <circle cx="24" cy="152" r="2.8" fill="#FDE047" fillOpacity="0.65" />
      </g>
    </svg>
  );
};

interface WheatClusterProps {
  x: number;
  scale?: number;
  flip?: boolean;
  swayClass: string;
}

const WheatSheaf: React.FC<WheatClusterProps> = ({
  x,
  scale = 1,
  flip = false,
  swayClass,
}) => {
  const dir = flip ? -1 : 1;
  return (
    <g transform={`translate(${x}, 340) scale(${scale})`}>
      <g className={swayClass}>
        {/* Main tall wheat stalk rising above the foreground ridge into sunset glow */}
        <path
          d={`M0 0 Q${12 * dir} -78 ${22 * dir} -154`}
          stroke="#150D1A"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        {/* Leaf blades */}
        <path
          d={`M${5 * dir} -42 Q${24 * dir} -66 ${36 * dir} -58`}
          stroke="#150D1A"
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
        />
        <path
          d={`M${9 * dir} -74 Q${-14 * dir} -98 ${-24 * dir} -88`}
          stroke="#150D1A"
          strokeWidth="2"
          fill="none"
          strokeLinecap="round"
        />
        {/* Detailed golden wheat ear (grains + awns) */}
        <g transform={`translate(${22 * dir}, -154) rotate(${9 * dir})`}>
          {[-6, -15, -24, -33, -42].map((gy, i) => (
            <g key={gy}>
              <ellipse
                cx={-3.4}
                cy={gy}
                rx="3.3"
                ry="6.2"
                transform={`rotate(-22 -3.4 ${gy})`}
                fill={i % 2 === 0 ? '#D97706' : '#F59E0B'}
                fillOpacity="0.82"
                stroke="#150D1A"
                strokeWidth="1.2"
              />
              <ellipse
                cx={3.4}
                cy={gy - 2}
                rx="3.3"
                ry="6.2"
                transform={`rotate(22 3.4 ${gy - 2})`}
                fill={i % 2 === 0 ? '#F59E0B' : '#D97706'}
                fillOpacity="0.82"
                stroke="#150D1A"
                strokeWidth="1.2"
              />
            </g>
          ))}
          {/* Awns / whiskers */}
          <path
            d="M-3 -47 L-7 -65 M0 -50 L0 -68 M3 -47 L7 -65"
            stroke="#FDE68A"
            strokeOpacity="0.58"
            strokeWidth="1.1"
            strokeLinecap="round"
          />
        </g>

        {/* Companion medium stalk */}
        <path
          d={`M${17 * dir} 0 Q${27 * dir} -56 ${36 * dir} -118`}
          stroke="#150D1A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <g transform={`translate(${36 * dir}, -118) rotate(${15 * dir})`}>
          {[-5, -13, -21, -29].map((gy) => (
            <g key={gy}>
              <ellipse
                cx={-2.8}
                cy={gy}
                rx="2.8"
                ry="5.2"
                transform={`rotate(-20 -2.8 ${gy})`}
                fill="#D97706"
                fillOpacity="0.76"
                stroke="#150D1A"
                strokeWidth="1.1"
              />
              <ellipse
                cx={2.8}
                cy={gy - 1.5}
                rx="2.8"
                ry="5.2"
                transform={`rotate(20 2.8 ${gy - 1.5})`}
                fill="#F59E0B"
                fillOpacity="0.72"
                stroke="#150D1A"
                strokeWidth="1.1"
              />
            </g>
          ))}
          <path
            d="M-2 -33 L-5 -47 M2 -33 L5 -47"
            stroke="#FDE68A"
            strokeOpacity="0.5"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </g>
      </g>
    </g>
  );
};

const LEFT_WHEAT_SHEAVES = [
  { x: 38, scale: 1.12, flip: false, desktopOnly: false },
  { x: 96, scale: 0.96, flip: true, desktopOnly: false },
  { x: 158, scale: 1.14, flip: false, desktopOnly: false },
  { x: 222, scale: 0.95, flip: true, desktopOnly: true },
  { x: 288, scale: 1.06, flip: false, desktopOnly: true },
  { x: 356, scale: 0.9, flip: true, desktopOnly: true },
];

const RIGHT_WHEAT_SHEAVES = [
  { x: 1084, scale: 0.92, flip: false, desktopOnly: true },
  { x: 1152, scale: 1.06, flip: true, desktopOnly: true },
  { x: 1218, scale: 0.96, flip: false, desktopOnly: true },
  { x: 1282, scale: 1.14, flip: true, desktopOnly: false },
  { x: 1344, scale: 0.98, flip: false, desktopOnly: false },
  { x: 1400, scale: 1.1, flip: true, desktopOnly: false },
];

/**
 * Default Dusk Landing Scene: twilight sky, slow warm orange horizon glow, luminous crescent moon,
 * 3 overlapping hill layers, distant village silhouette, fuller bottom-edge wheat ears & stalks,
 * 2 larger drifting kites with strings, 20-30% viewport Phulkari corners with diagonal shimmer,
 * and soft glowing margin fireflies.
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
          'linear-gradient(180deg, #161024 0%, #241938 28%, #422446 56%, #682E42 78%, #9E523B 92%, #B86342 100%)',
      }}
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Warm Orange Horizon Sunset Glow */}
      <div
        style={{
          background:
            'radial-gradient(ellipse at 50% 82%, rgba(251, 146, 60, 0.36) 0%, rgba(245, 158, 11, 0.18) 38%, rgba(194, 109, 68, 0) 70%)',
          animationPlayState: paused ? 'paused' : 'running',
        }}
        className={`absolute inset-x-0 bottom-[6%] h-[42vh] ${
          paused ? '' : 'jugnu-sunset-glow'
        }`}
      />

      {/* Quiet Crescent Moon Centered in Upper Right Sky Gutter */}
      <div
        style={{ right: 'calc((100vw - 36rem) / 4 - 28px)' }}
        className="hidden min-[900px]:block absolute top-[18%] opacity-90"
      >
        <svg viewBox="0 0 64 64" className="w-14 h-14 overflow-visible" fill="none">
          <circle cx="32" cy="32" r="24" fill="#FDE68A" fillOpacity="0.18" />
          <path
            d="M37 14 A17 17 0 1 0 50 41 A14 14 0 1 1 37 14 Z"
            fill="#FEF3C7"
            fillOpacity="0.92"
          />
        </svg>
      </div>

      {/* Gutter-Capped Phulkari Corners with Card-Edge Fade Mask */}
      <PhulkariCornerMotif
        paused={paused}
        delay="0s"
        className="absolute top-0 left-0 opacity-90"
      />
      <PhulkariCornerMotif
        paused={paused}
        delay="-4s"
        className="absolute top-0 right-0 -scale-x-100 opacity-90"
      />
      <PhulkariCornerMotif
        paused={paused}
        delay="-7s"
        className="hidden md:block absolute bottom-0 left-0 -scale-y-100 opacity-85"
      />
      <PhulkariCornerMotif
        paused={paused}
        delay="-10s"
        className="hidden md:block absolute bottom-0 right-0 -scale-100 opacity-85"
      />

      {/* 2 Sky-Gutter Drifting Kites Sized & Centered So None Clip or Hide Behind Centerpiece */}
      <div
        style={{
          left: 'max(16px, calc((100vw - 36rem) / 4 - 36px))',
          ...(paused
            ? { animationPlayState: 'paused' }
            : { animationDuration: '9s', animationDelay: '-2s' }),
        }}
        className={`hidden min-[900px]:block absolute top-[28%] opacity-85 ${
          paused ? '' : 'jugnu-kite-drift'
        }`}
      >
        <svg viewBox="0 0 84 185" className="w-16 xl:w-[74px] h-auto overflow-visible" fill="none">
          <polygon
            points="42,6 74,36 42,68 10,36"
            fill="#EA580C"
            fillOpacity="0.78"
            stroke="#FEF3C7"
            strokeOpacity="0.65"
            strokeWidth="1.6"
          />
          <path
            d="M42 6 L42 68 M10 36 Q42 26 74 36"
            stroke="#FEF3C7"
            strokeOpacity="0.52"
            strokeWidth="1.2"
          />
          <path d="M42 68 L34 86 L50 86 Z" fill="#F59E0B" fillOpacity="0.78" />
          {/* Visible kite string (dor) drifting softly downward */}
          <path
            d="M42 68 C30 98 54 128 38 158 C32 170 36 178 40 185"
            stroke="#FEF3C7"
            strokeOpacity="0.55"
            strokeWidth="1.35"
            strokeDasharray="3 3"
          />
        </svg>
      </div>

      <div
        style={{
          right: 'max(16px, calc((100vw - 36rem) / 4 - 34px))',
          ...(paused
            ? { animationPlayState: 'paused' }
            : { animationDuration: '11s', animationDelay: '-5s' }),
        }}
        className={`hidden min-[900px]:block absolute top-[40%] opacity-82 ${
          paused ? '' : 'jugnu-kite-drift'
        }`}
      >
        <svg viewBox="0 0 84 185" className="w-14 xl:w-16 h-auto overflow-visible" fill="none">
          <polygon
            points="42,8 70,35 42,64 14,35"
            fill="#DB2777"
            fillOpacity="0.75"
            stroke="#FEF3C7"
            strokeOpacity="0.62"
            strokeWidth="1.6"
          />
          <path
            d="M42 8 L42 64 M14 35 Q42 25 70 35"
            stroke="#FEF3C7"
            strokeOpacity="0.5"
            strokeWidth="1.2"
          />
          <path d="M42 64 L35 80 L49 80 Z" fill="#0D9488" fillOpacity="0.78" />
          {/* Visible kite string (dor) */}
          <path
            d="M42 64 C54 96 30 128 46 158 C51 169 48 178 44 185"
            stroke="#FEF3C7"
            strokeOpacity="0.52"
            strokeWidth="1.35"
            strokeDasharray="3 3"
          />
        </svg>
      </div>

      {/* 3 Overlapping Hill Layers + Village Horizon Silhouette + Fuller Bottom-Edge Wheat */}
      <svg
        viewBox="0 0 1440 340"
        preserveAspectRatio="none"
        className="absolute bottom-0 inset-x-0 w-full h-[30vh] min-h-[190px] max-h-[330px]"
        fill="none"
      >
        {/* Layer 1 (Farthest Ridge) */}
        <path
          d="M0 198 Q180 122 390 162 T860 144 T1220 168 Q1340 146 1440 162 L1440 340 L0 340 Z"
          fill="#3E2346"
          fillOpacity="0.88"
        />

        {/* Layer 2 (Middle Foothill Ridge) */}
        <path
          d="M0 232 Q250 176 520 212 T1040 192 T1440 218 L1440 340 L0 340 Z"
          fill="#2A1732"
        />

        {/* Distant Punjabi Village (Pind) Silhouette Resting in Open Horizon Margins with Warm Glowing Windows & Smoke Wisps */}
        <g className="hidden md:inline" fill="#1F1226">
          {/* Left margin village courtyard homes, chimney & peepal tree */}
          <rect x="64" y="196" width="38" height="24" rx="1" />
          <rect x="74" y="186" width="5" height="11" rx="0.5" />
          <rect x="106" y="190" width="28" height="30" rx="1" />
          <path d="M148 218 L148 194 Q156 182 164 194 L164 218 Z" />
          <rect x="168" y="200" width="28" height="20" rx="1" />
          <circle cx="44" cy="195" r="14" />
          <circle cx="30" cy="202" r="10" />
          <rect x="41" y="204" width="5" height="18" />

          {/* Tiny warm glowing windows & hearth glow (left village) */}
          <circle cx="75" cy="205" r="7" fill="#F59E0B" fillOpacity="0.22" />
          <rect x="71" y="202" width="4" height="5" rx="0.6" fill="#FDE047" fillOpacity="0.82" />
          <rect x="77" y="202" width="4" height="5" rx="0.6" fill="#F59E0B" fillOpacity="0.72" />
          <rect x="90" y="207" width="4.5" height="7" rx="0.6" fill="#F59E0B" fillOpacity="0.62" />
          <rect x="112" y="197" width="4" height="5" rx="0.6" fill="#FDE047" fillOpacity="0.8" />
          <rect x="119" y="197" width="4" height="5" rx="0.6" fill="#F59E0B" fillOpacity="0.7" />
          <rect x="176" y="206" width="4" height="5" rx="0.6" fill="#FDE047" fillOpacity="0.76" />
          <rect x="184" y="206" width="4" height="5" rx="0.6" fill="#F59E0B" fillOpacity="0.65" />

          {/* Slow chimney-smoke wisp (left cottage) */}
          <g transform="translate(76.5, 186)">
            <g className={paused ? '' : 'jugnu-smoke-wisp'}>
              <path
                d="M0 0 C-3 -10 5 -20 -2 -32 C-6 -40 3 -50 0 -58"
                stroke="#FEF3C7"
                strokeOpacity="0.52"
                strokeWidth="2.4"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M1.5 -8 C6 -18 -2 -28 3 -39 C5 -45 1 -53 4 -61"
                stroke="#FDE68A"
                strokeOpacity="0.36"
                strokeWidth="1.7"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          </g>

          {/* Right margin village mosque dome, minar, courtyard cottage & chimney */}
          <rect x="1250" y="192" width="36" height="26" rx="1" />
          <path d="M1256 192 Q1268 176 1280 192 Z" />
          <rect x="1290" y="176" width="7" height="42" />
          <path d="M1289 176 Q1293.5 168 1298 176 Z" />
          <rect x="1303" y="197" width="38" height="23" rx="1" />
          <rect x="1329" y="187" width="5" height="11" rx="0.5" />
          <circle cx="1362" cy="198" r="13" />
          <circle cx="1376" cy="204" r="9" />
          <rect x="1360" y="206" width="4" height="16" />

          {/* Tiny warm glowing windows (right village) */}
          <rect x="1260" y="202" width="4" height="5" rx="0.6" fill="#F59E0B" fillOpacity="0.72" />
          <rect x="1271" y="202" width="4" height="5" rx="0.6" fill="#FDE047" fillOpacity="0.78" />
          <circle cx="1316" cy="206" r="6.5" fill="#F59E0B" fillOpacity="0.2" />
          <rect x="1311" y="204" width="4" height="5" rx="0.6" fill="#FDE047" fillOpacity="0.82" />
          <rect x="1317" y="204" width="4" height="5" rx="0.6" fill="#F59E0B" fillOpacity="0.74" />
          <rect x="1329" y="206" width="4" height="6" rx="0.6" fill="#FDE047" fillOpacity="0.68" />

          {/* Slow chimney-smoke wisp (right cottage) */}
          <g transform="translate(1331.5, 187)">
            <g
              style={paused ? undefined : { animationDelay: '-2.6s' }}
              className={paused ? '' : 'jugnu-smoke-wisp'}
            >
              <path
                d="M0 0 C4 -10 -4 -21 2 -33 C6 -41 -2 -51 1 -59"
                stroke="#FEF3C7"
                strokeOpacity="0.52"
                strokeWidth="2.3"
                strokeLinecap="round"
                fill="none"
              />
              <path
                d="M-1.5 -9 C-5 -19 3 -29 -2 -40 C-4 -46 0 -54 -3 -62"
                stroke="#FDE68A"
                strokeOpacity="0.36"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          </g>
        </g>

        {/* Layer 3 (Nearest Foreground Hill) */}
        <path
          d="M0 268 Q310 226 680 256 T1260 242 Q1370 248 1440 258 L1440 340 L0 340 Z"
          fill="#180E20"
        />

        {/* Fuller Bottom-Edge Wheat Sheaves (Left Margin) */}
        <g>
          {LEFT_WHEAT_SHEAVES.map((w, idx) => (
            <g
              key={`lw-${w.x}`}
              className={w.desktopOnly ? 'hidden md:inline' : 'inline'}
            >
              <WheatSheaf
                x={w.x}
                scale={w.scale}
                flip={w.flip}
                swayClass={
                  paused
                    ? ''
                    : idx % 2 === 0
                      ? 'jugnu-wheat-sway-a'
                      : 'jugnu-wheat-sway-b'
                }
              />
            </g>
          ))}
        </g>

        {/* Fuller Bottom-Edge Wheat Sheaves (Right Margin) */}
        <g>
          {RIGHT_WHEAT_SHEAVES.map((w, idx) => (
            <g
              key={`rw-${w.x}`}
              className={w.desktopOnly ? 'hidden md:inline' : 'inline'}
            >
              <WheatSheaf
                x={w.x}
                scale={w.scale}
                flip={w.flip}
                swayClass={
                  paused
                    ? ''
                    : idx % 2 === 0
                      ? 'jugnu-wheat-sway-b'
                      : 'jugnu-wheat-sway-a'
                }
              />
            </g>
          ))}
        </g>

        {/* Ground Anchoring Earth Band */}
        <rect x="0" y="318" width="1440" height="22" fill="#120B18" />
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
            fly.mobileVisible ? 'block' : 'hidden min-[900px]:block'
          } ${paused ? '' : fly.driftClass}`}
        >
          <SoftGlowingFireflyOrb size={fly.size} paused={paused} />
        </div>
      ))}
    </div>
  );
};
