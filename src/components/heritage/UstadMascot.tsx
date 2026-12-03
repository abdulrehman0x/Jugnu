import React from 'react';
import { motion } from 'motion/react';
import { FeedbackPersona } from '../../lib/personaFeedbackEngine';

export type UstadMood = 'idle' | 'happy' | 'shocked' | 'toast' | 'wink';
export type MascotCharacter = 'ustad' | FeedbackPersona;

interface UstadMascotProps {
  mood?: UstadMood;
  persona?: MascotCharacter;
  caption?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-16 h-16',
  md: 'w-20 h-20',
  lg: 'w-24 h-24',
};

const CHARACTER_LABELS: Record<MascotCharacter, string> = {
  ustad: 'Ustad Jee Mascot',
  dramatic_phupho: 'Dramatic Phupho Character',
  strict_taya: 'Strict Taya Character',
  chill_yaar: 'Chill Yaar Character',
};

export const UstadMascot: React.FC<UstadMascotProps> = ({
  mood = 'idle',
  persona = 'ustad',
  caption,
  size = 'md',
  className = '',
}) => {
  const ringBg =
    persona === 'dramatic_phupho'
      ? '#FCE7F3'
      : persona === 'strict_taya'
      ? '#FFEDD5'
      : persona === 'chill_yaar'
      ? '#CCFBF1'
      : '#FEF3C7';

  const ringStroke =
    persona === 'dramatic_phupho'
      ? '#DB2777'
      : persona === 'strict_taya'
      ? '#EA580C'
      : '#0D9488';

  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <motion.div
        key={`${persona}-${mood}`}
        initial={{ scale: 0.92, rotate: mood === 'shocked' ? -4 : 0 }}
        animate={{
          scale: 1,
          rotate: mood === 'happy' || mood === 'toast' ? [0, -3, 3, 0] : 0,
        }}
        transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
        className={`${SIZE_MAP[size]} shrink-0`}
      >
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full"
          aria-label={CHARACTER_LABELS[persona]}
        >
          <circle cx="60" cy="60" r="56" fill={ringBg} stroke="#1C1917" strokeWidth="3.5" />
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke={ringStroke}
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          {/* ==================== DRAMATIC PHUPHO ==================== */}
          {persona === 'dramatic_phupho' && (
            <>
              <path
                d="M22 106 C20 56, 30 22, 60 20 C90 22, 100 56, 98 106 Z"
                fill="#DB2777"
                stroke="#1C1917"
                strokeWidth="3"
              />
              <path
                d="M31 76 C29 44, 41 25, 60 25 C79 25, 91 44, 89 76"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.8"
                strokeDasharray="4 3"
              />
              <path
                d="M27 106 C32 85, 88 85, 93 106 Z"
                fill="#BE185D"
                stroke="#1C1917"
                strokeWidth="3"
              />
              <path d="M51 87 L60 104 L69 87" fill="#FEF3C7" stroke="#1C1917" strokeWidth="2.2" />

              <circle cx="33" cy="68" r="4.5" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.8" />
              <circle cx="87" cy="68" r="4.5" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.8" />
              <circle cx="33" cy="75" r="2.5" fill="#0D9488" stroke="#1C1917" strokeWidth="1.5" />
              <circle cx="87" cy="75" r="2.5" fill="#0D9488" stroke="#1C1917" strokeWidth="1.5" />

              <ellipse cx="60" cy="60" rx="24" ry="24" fill="#FDE6C4" stroke="#1C1917" strokeWidth="3" />
              <path
                d="M36 53 C38 35, 82 35, 84 53 C76 44, 65 42, 60 46 C55 42, 44 44, 36 53 Z"
                fill="#1C1917"
              />
              <circle cx="60" cy="40" r="3.8" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.8" />
              <circle cx="60" cy="40" r="1.4" fill="#DB2777" />

              <path
                d={mood === 'shocked' ? 'M43 48 Q49 41 55 47' : 'M43 51 Q49 46 55 50'}
                fill="none"
                stroke="#1C1917"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d={mood === 'shocked' ? 'M65 47 Q71 41 77 48' : 'M65 50 Q71 46 77 51'}
                fill="none"
                stroke="#1C1917"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {mood === 'wink' ? (
                <>
                  <circle cx="49" cy="57" r="3" fill="#1C1917" />
                  <path d="M66 57 Q71 53 76 57" fill="none" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />
                </>
              ) : mood === 'happy' || mood === 'toast' ? (
                <>
                  <path d="M44 57 Q49 52 54 57" fill="none" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M66 57 Q71 52 76 57" fill="none" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="49" cy="57" r={mood === 'shocked' ? 3.8 : 3} fill="#1C1917" />
                  <circle cx="71" cy="57" r={mood === 'shocked' ? 3.8 : 3} fill="#1C1917" />
                </>
              )}
              <rect x="40" y="51" width="17" height="12" rx="5" fill="none" stroke="#9D174D" strokeWidth="2" />
              <rect x="63" y="51" width="17" height="12" rx="5" fill="none" stroke="#9D174D" strokeWidth="2" />
              <line x1="57" y1="56" x2="63" y2="56" stroke="#9D174D" strokeWidth="2" />

              <path d="M60 58 L58 64 L62 65" fill="none" stroke="#B45309" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="55.5" cy="64.5" r="1.8" fill="#F59E0B" stroke="#1C1917" strokeWidth="1" />

              {mood === 'shocked' ? (
                <ellipse cx="60" cy="74" rx="4.5" ry="5.2" fill="#DC2626" stroke="#1C1917" strokeWidth="2" />
              ) : mood === 'happy' || mood === 'toast' || mood === 'wink' ? (
                <path d="M52 72 Q60 79 68 72" fill="none" stroke="#BE185D" strokeWidth="2.5" strokeLinecap="round" />
              ) : (
                <path d="M54 73 Q60 75 66 73" fill="none" stroke="#BE185D" strokeWidth="2.2" strokeLinecap="round" />
              )}

              {mood === 'shocked' ? (
                <g transform="translate(79, 68)">
                  <ellipse cx="7" cy="9" rx="6" ry="8" fill="#FDE6C4" stroke="#1C1917" strokeWidth="2.2" />
                  <circle cx="4" cy="14" r="2.2" fill="#F59E0B" />
                </g>
              ) : (
                <g transform="translate(82, 74)">
                  <rect x="0" y="6" width="18" height="16" rx="3" fill="#FFFBEB" stroke="#1C1917" strokeWidth="2.2" />
                  <path d="M18 9 C24 9, 24 18, 18 18" fill="none" stroke="#1C1917" strokeWidth="2.2" />
                  <rect x="2" y="8" width="14" height="5" fill="#EA580C" />
                  <path d="M5 4 Q3 0 5 -4" fill="none" stroke="#DB2777" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M11 4 Q13 0 11 -4" fill="none" stroke="#DB2777" strokeWidth="1.8" strokeLinecap="round" />
                </g>
              )}
            </>
          )}

          {/* ==================== STRICT TAYA ==================== */}
          {persona === 'strict_taya' && (
            <>
              <path
                d="M23 106 C28 84, 92 84, 97 106 Z"
                fill="#7C2D12"
                stroke="#1C1917"
                strokeWidth="3"
              />
              <path d="M51 87 L60 105 L69 87" fill="#FFFBEB" stroke="#1C1917" strokeWidth="2.2" />
              <polygon points="73,95 81,92 82,99 74,101" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.5" />

              <path
                d="M32 45 C32 20, 88 20, 88 45 C78 40, 42 40, 32 45 Z"
                fill="#1C1917"
                stroke="#1C1917"
                strokeWidth="3"
              />
              <path d="M40 31 Q60 26 80 31" fill="none" stroke="#78716C" strokeWidth="2" strokeLinecap="round" />

              <circle cx="34" cy="60" r="5" fill="#F5D0A9" stroke="#1C1917" strokeWidth="2.4" />
              <circle cx="86" cy="60" r="5" fill="#F5D0A9" stroke="#1C1917" strokeWidth="2.4" />
              <ellipse cx="60" cy="61" rx="25" ry="24" fill="#F5D0A9" stroke="#1C1917" strokeWidth="3" />

              <path
                d="M37 64 C37 85, 83 85, 83 64 C78 73, 70 76, 60 76 C50 76, 42 73, 37 64 Z"
                fill="#57534E"
                stroke="#1C1917"
                strokeWidth="2"
              />

              <path
                d={mood === 'shocked' ? 'M41 48 L55 51' : 'M41 50 Q48 47 55 51'}
                fill="none"
                stroke="#1C1917"
                strokeWidth="3.4"
                strokeLinecap="round"
              />
              <path
                d={mood === 'shocked' ? 'M79 48 L65 51' : 'M65 51 Q72 47 79 50'}
                fill="none"
                stroke="#1C1917"
                strokeWidth="3.4"
                strokeLinecap="round"
              />

              {mood === 'wink' ? (
                <>
                  <circle cx="49" cy="57" r="3" fill="#1C1917" />
                  <path d="M66 57 Q71 54 76 57" fill="none" stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="49" cy="57" r={mood === 'shocked' ? 3.8 : 3} fill="#1C1917" />
                  <circle cx="71" cy="57" r={mood === 'shocked' ? 3.8 : 3} fill="#1C1917" />
                </>
              )}
              <circle cx="49" cy="57" r="8" fill="none" stroke="#1C1917" strokeWidth="2" />
              <circle cx="71" cy="57" r="8" fill="none" stroke="#1C1917" strokeWidth="2" />
              <line x1="57" y1="57" x2="63" y2="57" stroke="#1C1917" strokeWidth="2" />

              <path
                d="M60 66 C52 63, 44 65, 40 70 C46 71, 53 69, 60 68 C67 69, 74 71, 80 70 C76 65, 68 63, 60 66 Z"
                fill="#1C1917"
              />

              {mood === 'shocked' ? (
                <ellipse cx="60" cy="76" rx="4.2" ry="4.8" fill="#DC2626" stroke="#1C1917" strokeWidth="1.8" />
              ) : mood === 'happy' || mood === 'toast' || mood === 'wink' ? (
                <path d="M53 74 Q60 79 67 74" fill="none" stroke="#FFFBEB" strokeWidth="2.2" strokeLinecap="round" />
              ) : (
                <line x1="53" y1="75" x2="67" y2="75" stroke="#FFFBEB" strokeWidth="2.2" strokeLinecap="round" />
              )}

              {mood !== 'shocked' && (
                <g transform="translate(82, 74)">
                  <rect x="0" y="6" width="18" height="16" rx="3" fill="#FFFBEB" stroke="#1C1917" strokeWidth="2.2" />
                  <path d="M18 9 C24 9, 24 18, 18 18" fill="none" stroke="#1C1917" strokeWidth="2.2" />
                  <rect x="2" y="8" width="14" height="5" fill="#EA580C" />
                  <path d="M6 4 Q4 0 6 -4" fill="none" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M12 4 Q14 0 12 -4" fill="none" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
                </g>
              )}
            </>
          )}

          {/* ==================== CHILL YAAR ==================== */}
          {persona === 'chill_yaar' && (
            <>
              <path
                d="M23 106 C28 83, 92 83, 97 106 Z"
                fill="#0369A1"
                stroke="#1C1917"
                strokeWidth="3"
              />
              <path
                d="M44 88 Q60 99 76 88"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <line x1="53" y1="93" x2="53" y2="104" stroke="#FFFBEB" strokeWidth="2" strokeLinecap="round" />
              <line x1="67" y1="93" x2="67" y2="104" stroke="#FFFBEB" strokeWidth="2" strokeLinecap="round" />

              <circle cx="34" cy="61" r="5" fill="#FDE6C4" stroke="#1C1917" strokeWidth="2.4" />
              <circle cx="86" cy="61" r="5" fill="#FDE6C4" stroke="#1C1917" strokeWidth="2.4" />
              <ellipse cx="60" cy="61" rx="25" ry="24" fill="#FDE6C4" stroke="#1C1917" strokeWidth="3" />

              <path
                d="M34 55 C34 26, 86 24, 86 55 C82 43, 73 40, 66 44 C62 36, 52 38, 48 45 C42 41, 37 47, 34 55 Z"
                fill="#1C1917"
              />

              {mood === 'idle' || mood === 'toast' ? (
                <g>
                  <rect x="40" y="51" width="18" height="11" rx="4" fill="#1C1917" stroke="#F59E0B" strokeWidth="1.8" />
                  <rect x="62" y="51" width="18" height="11" rx="4" fill="#1C1917" stroke="#F59E0B" strokeWidth="1.8" />
                  <line x1="58" y1="56" x2="62" y2="56" stroke="#F59E0B" strokeWidth="1.8" />
                  <line x1="44" y1="54" x2="49" y2="54" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="66" y1="54" x2="71" y2="54" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
                </g>
              ) : (
                <>
                  <rect x="42" y="34" width="15" height="9" rx="3" fill="#0D9488" stroke="#1C1917" strokeWidth="1.6" />
                  <rect x="63" y="34" width="15" height="9" rx="3" fill="#0D9488" stroke="#1C1917" strokeWidth="1.6" />
                  <line x1="57" y1="38" x2="63" y2="38" stroke="#1C1917" strokeWidth="1.6" />
                  <path d="M43 50 Q49 46 55 50" fill="none" stroke="#1C1917" strokeWidth="2.4" strokeLinecap="round" />
                  <path d="M65 50 Q71 46 77 50" fill="none" stroke="#1C1917" strokeWidth="2.4" strokeLinecap="round" />
                  {mood === 'wink' ? (
                    <>
                      <circle cx="49" cy="57" r="3.2" fill="#1C1917" />
                      <path d="M66 57 Q71 53 76 57" fill="none" stroke="#1C1917" strokeWidth="2.6" strokeLinecap="round" />
                    </>
                  ) : (
                    <>
                      <circle cx="49" cy="57" r={mood === 'shocked' ? 4.2 : 3.2} fill="#1C1917" />
                      <circle cx="71" cy="57" r={mood === 'shocked' ? 4.2 : 3.2} fill="#1C1917" />
                    </>
                  )}
                </>
              )}

              <path
                d="M44 72 Q60 84 76 72"
                fill="none"
                stroke="#78716C"
                strokeWidth="1.6"
                strokeDasharray="2 3"
              />
              {mood === 'shocked' ? (
                <ellipse cx="60" cy="74" rx="4.5" ry="5.5" fill="#DC2626" stroke="#1C1917" strokeWidth="1.8" />
              ) : (
                <path
                  d="M50 71 Q60 80 70 71"
                  fill="none"
                  stroke="#1C1917"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              )}

              <g transform="translate(82, 74)">
                <polygon points="2,6 16,6 14,22 4,22" fill="#FFFBEB" stroke="#1C1917" strokeWidth="2" />
                <rect x="3" y="10" width="12" height="5" fill="#EA580C" />
                <path d="M6 3 Q4 0 6 -3" fill="none" stroke="#0D9488" strokeWidth="1.8" strokeLinecap="round" />
                <path d="M12 3 Q14 0 12 -3" fill="none" stroke="#0D9488" strokeWidth="1.8" strokeLinecap="round" />
              </g>
            </>
          )}

          {/* ==================== DEFAULT USTAD JEE ==================== */}
          {persona === 'ustad' && (
            <>
              <path
                d="M24 106 C28 84, 92 84, 96 106 Z"
                fill="#0D9488"
                stroke="#1C1917"
                strokeWidth="3"
              />
              <path d="M50 88 L60 106 L70 88" fill="#FFFBEB" stroke="#1C1917" strokeWidth="2.4" />

              <path
                d="M28 42 C30 18, 90 18, 92 42 C82 36, 38 36, 28 42 Z"
                fill="#EA580C"
                stroke="#1C1917"
                strokeWidth="3"
              />
              <path
                d="M34 33 Q60 25 86 33"
                fill="none"
                stroke="#F59E0B"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="60" cy="24" r="4.5" fill="#F59E0B" stroke="#1C1917" strokeWidth="1.8" />

              <ellipse cx="60" cy="60" rx="26" ry="25" fill="#FDE6C4" stroke="#1C1917" strokeWidth="3" />
              <circle cx="33" cy="60" r="5" fill="#FDE6C4" stroke="#1C1917" strokeWidth="2.4" />
              <circle cx="87" cy="60" r="5" fill="#FDE6C4" stroke="#1C1917" strokeWidth="2.4" />

              <path
                d={mood === 'shocked' ? 'M43 46 Q49 41 55 46' : 'M43 49 Q49 46 55 49'}
                fill="none"
                stroke="#1C1917"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d={mood === 'shocked' ? 'M65 46 Q71 41 77 46' : 'M65 49 Q71 46 77 49'}
                fill="none"
                stroke="#1C1917"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              {mood === 'wink' ? (
                <>
                  <circle cx="49" cy="56" r="3.2" fill="#1C1917" />
                  <path
                    d="M66 56 Q71 52 76 56"
                    fill="none"
                    stroke="#1C1917"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </>
              ) : mood === 'happy' || mood === 'toast' ? (
                <>
                  <path d="M44 57 Q49 52 54 57" fill="none" stroke="#1C1917" strokeWidth="2.8" strokeLinecap="round" />
                  <path d="M66 57 Q71 52 76 57" fill="none" stroke="#1C1917" strokeWidth="2.8" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <circle cx="49" cy="56" r={mood === 'shocked' ? 4.2 : 3.2} fill="#1C1917" />
                  <circle cx="71" cy="56" r={mood === 'shocked' ? 4.2 : 3.2} fill="#1C1917" />
                </>
              )}

              <path
                d="M60 66 C53 63, 44 65, 39 71 C45 73, 53 71, 60 69 C67 71, 75 73, 81 71 C76 65, 67 63, 60 66 Z"
                fill="#1C1917"
              />

              {mood === 'shocked' ? (
                <ellipse cx="60" cy="76" rx="4.5" ry="5.5" fill="#DC2626" stroke="#1C1917" strokeWidth="2" />
              ) : mood === 'happy' || mood === 'toast' || mood === 'wink' ? (
                <path
                  d="M52 74 Q60 82 68 74"
                  fill="none"
                  stroke="#1C1917"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M54 75 Q60 78 66 75"
                  fill="none"
                  stroke="#1C1917"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              )}

              {(mood === 'toast' || mood === 'happy' || mood === 'idle') && (
                <g transform="translate(82, 74)">
                  <rect x="0" y="6" width="18" height="16" rx="3" fill="#FFFBEB" stroke="#1C1917" strokeWidth="2.2" />
                  <path d="M18 9 C24 9, 24 18, 18 18" fill="none" stroke="#1C1917" strokeWidth="2.2" />
                  <rect x="2" y="8" width="14" height="5" fill="#F59E0B" />
                  <path d="M6 4 Q4 0 6 -4" fill="none" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M12 4 Q14 0 12 -4" fill="none" stroke="#EA580C" strokeWidth="1.8" strokeLinecap="round" />
                </g>
              )}
            </>
          )}
        </svg>
      </motion.div>

      {caption && (
        <div className="tactile-card rounded-2xl px-4 py-2.5 text-sm font-semibold text-[#1C1917] max-w-md">
          {caption}
        </div>
      )}
    </div>
  );
};
