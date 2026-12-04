import React, { useEffect, useState } from 'react';

interface JugnuFireflyProps {
  className?: string;
  calmMode?: boolean;
}

export const JugnuFirefly: React.FC<JugnuFireflyProps> = ({
  className = 'w-8 h-8',
  calmMode = false,
}) => (
  <svg
    viewBox="0 0 40 40"
    className={`${className} shrink-0 overflow-visible`}
    fill="none"
    aria-hidden="true"
  >
    {/* Warm outer lantern glow */}
    <circle
      cx="20"
      cy="26"
      r="11"
      fill="#F59E0B"
      opacity="0.28"
      className={calmMode ? '' : 'jugnu-firefly-aura'}
    />
    <circle
      cx="20"
      cy="26"
      r="7"
      fill="#FDE047"
      opacity="0.55"
      className={calmMode ? '' : 'jugnu-firefly-aura'}
    />

    {/* Translucent wings */}
    <path
      d="M17 17 C10 10, 5 14, 9 20 C11 23, 15 21, 17 19 Z"
      fill="#CCFBF1"
      stroke="#1C1917"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M23 17 C30 10, 35 14, 31 20 C29 23, 25 21, 23 19 Z"
      fill="#CCFBF1"
      stroke="#1C1917"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />

    {/* Antennae */}
    <path
      d="M18 11 Q16 7 14 7 M22 11 Q24 7 26 7"
      stroke="#1C1917"
      strokeWidth="1.5"
      strokeLinecap="round"
    />

    {/* Head & thorax */}
    <circle cx="20" cy="13.5" r="3.4" fill="#1C1917" />
    <ellipse cx="20" cy="18.5" rx="3.8" ry="3.2" fill="#44403C" stroke="#1C1917" strokeWidth="1.4" />

    {/* Glowing abdomen */}
    <ellipse
      cx="20"
      cy="25.5"
      rx="4.6"
      ry="5.5"
      fill="#FDE047"
      stroke="#1C1917"
      strokeWidth="1.8"
    />
    <circle cx="19" cy="24.5" r="1.6" fill="#FFFBEB" />
  </svg>
);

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
        className={isSmall ? 'w-7 h-7' : 'w-9 h-9 sm:w-10 sm:h-10'}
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
          className={isSmall ? 'hidden min-[380px]:inline text-[#44403C]/45 font-bold' : 'text-[#44403C]/45 font-bold text-lg'}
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

interface MarginFirefliesProps {
  calmMode?: boolean;
}

const MARGIN_FIREFLIES = [
  {
    id: 'tl',
    posClass: 'top-8 left-3 sm:left-6',
    driftClass: 'jugnu-drift-a',
    duration: '14s',
    delay: '-3s',
    mobileVisible: true,
  },
  {
    id: 'tr',
    posClass: 'top-14 right-3 sm:right-7',
    driftClass: 'jugnu-drift-b',
    duration: '17s',
    delay: '-9s',
    mobileVisible: false,
  },
  {
    id: 'ml',
    posClass: 'top-1/2 left-2 sm:left-5',
    driftClass: 'jugnu-drift-c',
    duration: '19s',
    delay: '-5s',
    mobileVisible: false,
  },
  {
    id: 'mr',
    posClass: 'top-[58%] right-2 sm:right-6',
    driftClass: 'jugnu-drift-a',
    duration: '16s',
    delay: '-11s',
    mobileVisible: false,
  },
  {
    id: 'br',
    posClass: 'bottom-8 right-4 sm:right-8',
    driftClass: 'jugnu-drift-b',
    duration: '15s',
    delay: '-4s',
    mobileVisible: true,
  },
];

export const MarginFireflies: React.FC<MarginFirefliesProps> = ({
  calmMode = false,
}) => {
  const [tabHidden, setTabHidden] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const paused = calmMode || tabHidden;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {MARGIN_FIREFLIES.map((fly) => (
        <div
          key={fly.id}
          style={
            paused
              ? { animationPlayState: 'paused' }
              : {
                  animationDuration: fly.duration,
                  animationDelay: fly.delay,
                }
          }
          className={`absolute ${fly.posClass} ${
            fly.mobileVisible ? 'block' : 'hidden md:block'
          } ${paused ? '' : fly.driftClass}`}
        >
          <span className="relative flex items-center justify-center w-6 h-6">
            <span
              className={`absolute inset-0 rounded-full bg-[#F59E0B]/30 blur-[3px] ${
                paused ? '' : 'jugnu-firefly-aura'
              }`}
            />
            <span className="relative w-2.5 h-2.5 rounded-full bg-[#FDE047] border border-[#92400E]/60" />
          </span>
        </div>
      ))}
    </div>
  );
};
