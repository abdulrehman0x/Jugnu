import React, { useState } from 'react';
import {
  Check,
  Crown,
  MapPin,
  RotateCcw,
  BookOpen,
  ChevronDown,
  ChevronUp,
  GraduationCap,
  Lock,
  Smile,
  RefreshCw,
} from 'lucide-react';
import {
  CourseLevel,
  Dialect,
  Lesson,
  ScaffoldingStage,
  Unit,
} from '../../types/learning';
import { COURSE_LEVELS, PHRASE_MAP } from '../../data/curriculum';
import { NastaliqText } from '../shahmukhi/NastaliqText';
import {
  KashiArchCrest,
  PhoolPattiCorner,
  PhoolPattiDivider,
  TruckArtStickerCard,
} from '../heritage/TruckArtFrame';
import { UstadMascot } from '../heritage/UstadMascot';
import { AajDaLafzStickyNote } from '../heritage/AajDaLafzStickyNote';
import { playSoftTapFeedback } from '../../lib/soundEffects';
import { STICKER_UNLOCK_COST } from '../../lib/fsrsRepository';

interface HeritagePathProps {
  units: Unit[];
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  completedLessons: string[];
  lessonCrowns: Record<string, number>;
  unlockedStickers: string[];
  dueCount: number;
  mohars: number;
  streakDays: number;
  wordCheckedInToday: boolean;
  isGuest?: boolean;
  soundMuted?: boolean;
  onRequireAuth?: () => void;
  onStartLesson: (lesson: Lesson) => void;
  onOpenReview: () => void;
  onOpenScriptLab: () => void;
  onResetProgress: () => void;
  onCheckInWord: (dateKey: string) => void;
  onUnlockStickerWithMohars: (stickerId: string) => boolean;
}

const UNIT_STYLES: Record<
  Unit['accentColor'],
  {
    bannerBg: string;
    bannerText: string;
    nodeBg: string;
    highwayBorder: string;
  }
> = {
  marigold: {
    bannerBg: 'bg-[#F59E0B]',
    bannerText: 'text-[#1C1917]',
    nodeBg: 'bg-[#F59E0B] text-[#1C1917]',
    highwayBorder: 'border-[#F59E0B]/45',
  },
  peacock: {
    bannerBg: 'bg-[#0D9488]',
    bannerText: 'text-white',
    nodeBg: 'bg-[#0D9488] text-white',
    highwayBorder: 'border-[#0D9488]/40',
  },
  phulkari: {
    bannerBg: 'bg-[#DB2777]',
    bannerText: 'text-white',
    nodeBg: 'bg-[#DB2777] text-white',
    highwayBorder: 'border-[#DB2777]/40',
  },
};

const GT_ROAD_STOPS = ['Rawalpindi', 'Lahore', 'Multan', 'Faisalabad', 'Kasur', 'Taxila'];

const CHAI_TABLE_PROVERBS = [
  {
    majhi: {
      voweled: 'جَلیبیاں وانگوں گَلّاں نہ گُھماؤ!',
      plain: 'جلیبیاں وانگوں گلاں نہ گھماؤ!',
      roman: 'Jalebiyaan waangun gallaan na ghumao!',
    },
    pothohari: {
      voweled: 'جَلیبیاں وانگوں گَلّاں نِیاں وَلّاں نہ کَڈّھو!',
      plain: 'جلیبیاں وانگوں گلاں نیاں ولاں نہ کڈھو!',
      roman: 'Jalebiyaan waangun gallaan nyaan wallaan na kaḍḍho!',
    },
    english: 'Stop twisting your story like hot spiral jalebis!',
  },
  {
    majhi: {
      voweled: 'پیٹ تاں بھَر گِیا، پَر جَلیبی دی تھاں ہَےگی اے!',
      plain: 'پیٹ تاں بھر گیا، پر جلیبی دی تھاں ہےگی اے!',
      roman: 'Peṭ taan bhar gya, par jalebi di thaan haigi ae!',
    },
    pothohari: {
      voweled: 'ڈِھڈّ تاں بھَر گِیا، پَر جَلیبی جِتنی جَگہ ہَےگی اے!',
      plain: 'ڈھڈ تاں بھر گیا، پر جلیبی جتنی جگہ ہےگی اے!',
      roman: 'Ḍhiḍḍ taan bhar gya, par jalebi jitni jagah haigi e!',
    },
    english: 'My stomach is full, yet dessert has its own pocket!',
  },
  {
    majhi: {
      voweled: 'ہَسّ کے لَنگھ جا، ویکھ کے نہ سَڑ!',
      plain: 'ہس کے لنگھ جا، ویکھ کے نہ سڑ!',
      roman: 'Hass ke langh ja, vekh ke na saṛ!',
    },
    pothohari: {
      voweled: 'ہَسّ کے لَنگھ جُل، تَکّ کے نہ سَڑ!',
      plain: 'ہس کے لنگھ جل، تک کے نہ سڑ!',
      roman: 'Hass ke langh jul, takk ke na saṛ!',
    },
    english: 'Pass by smiling, never burn with jealousy.',
  },
  {
    majhi: {
      voweled: 'سِر اَکّھاں تے، تُسی ساڈے مَہمان او!',
      plain: 'سر اکھاں تے، تسی ساڈے مہمان او!',
      roman: 'Sir akkhaan te, tussi saaḍe mehman o!',
    },
    pothohari: {
      voweled: 'سِر اَکّھاں اُتّے، تُساں اَساں دے مَہمان او!',
      plain: 'سر اکھاں اتے، تساں اساں دے مہمان او!',
      roman: 'Sir akkhaan utte, tussaan assaan de mehman o!',
    },
    english: 'Upon our head and eyes—you are always cherished!',
  },
];

function getCrownTierLabel(crowns: number): string {
  if (crowns >= 3) return 'Ustad';
  if (crowns === 2) return 'Traveler';
  return 'Apprentice';
}

export const HeritagePath: React.FC<HeritagePathProps> = ({
  units,
  dialect,
  scaffolding,
  completedLessons,
  lessonCrowns,
  unlockedStickers,
  dueCount,
  mohars,
  streakDays,
  wordCheckedInToday,
  isGuest = false,
  soundMuted = false,
  onRequireAuth,
  onStartLesson,
  onOpenReview,
  onOpenScriptLab,
  onResetProgress,
  onCheckInWord,
  onUnlockStickerWithMohars,
}) => {
  const [selectedLevel, setSelectedLevel] = useState<CourseLevel | 'all'>('all');
  const [openGrammarUnits, setOpenGrammarUnits] = useState<Record<string, boolean>>({});
  const [proverbIdx, setProverbIdx] = useState(0);

  const allLessons = units.flatMap((u) => u.lessons);
  const unit1Lessons = units.find((u) => u.id === 'unit-1')?.lessons ?? allLessons;
  const accessibleLessons = isGuest ? unit1Lessons : allLessons;

  const nextLesson =
    accessibleLessons.find((l) => !completedLessons.includes(l.id)) ??
    accessibleLessons[0];

  const totalLessons = allLessons.length;
  const completedCount = completedLessons.length;
  const nextLockedUnit =
    units.find((u) => !unlockedStickers.includes(u.sticker.id)) ?? units[0];

  const visibleUnits =
    selectedLevel === 'all'
      ? units
      : units.filter((u) => u.level === selectedLevel);

  const activeLevelMeta = COURSE_LEVELS.find((l) => l.id === selectedLevel);

  const toggleGrammar = (unitId: string) => {
    playSoftTapFeedback('tap', soundMuted);
    setOpenGrammarUnits((prev) => ({ ...prev, [unitId]: !prev[unitId] }));
  };

  return (
    <div className="space-y-8">
      {/* Top Dashboard Spotlight: Truck-Art Hero + Pinned 'Aaj da Lafz' Sticky Note */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 tactile-card rounded-3xl bg-[#FFFFFF] overflow-hidden">
          <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
          <div className="p-5 sm:p-7 relative space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-2.5 max-w-xl">
                <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-[#57534E]">
                  <span className="text-[#BE185D]">Grand Trunk Road Curriculum</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {dialect === 'majhi' ? 'Majhi (Lahore)' : 'Pothohari (Pindi)'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0F766E]">
                    {scaffolding === 1
                      ? 'Stage 1: Voweled + Roman'
                      : scaffolding === 2
                      ? 'Stage 2: Plain + Roman'
                      : 'Stage 3: Ustad Unvoweled'}
                  </span>
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-[#1C1917] tracking-tight">
                  Grand Trunk Road Journey: Rawalpindi to Kasur
                </h2>
                <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                  <span className="font-extrabold text-[#1C1917]">{totalLessons} lessons to speak and read Pakistani Punjabi</span>{' '}
                  across <span className="font-extrabold text-[#EA580C]">{units.length} units</span>. Master
                  everyday conversations, grammar, retroflex{' '}
                  <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg font-bold text-[#BE185D]">ݨ</span> &amp;{' '}
                  <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg font-bold text-[#BE185D]">ݪ</span>, idioms, and Sufi Kalam.
                </p>
              </div>
              <KashiArchCrest className="hidden md:block shrink-0" />
            </div>

            <div className="pt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-[#57534E]">
              {GT_ROAD_STOPS.map((city, i) => (
                <React.Fragment key={city}>
                  <span className="inline-flex items-center gap-1 text-[#1C1917]">
                    <MapPin className="w-3.5 h-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
                    <span>{city}</span>
                  </span>
                  {i < GT_ROAD_STOPS.length - 1 && (
                    <span className="text-[#57534E]" aria-hidden="true">→</span>
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <AajDaLafzStickyNote
            dialect={dialect}
            scaffolding={scaffolding}
            streakDays={streakDays}
            checkedInToday={wordCheckedInToday}
            soundMuted={soundMuted}
            onCheckInWord={onCheckInWord}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Winding GT Road Column */}
        <div className="lg:col-span-8 flex flex-col gap-8">
          {isGuest && (
            <div className="tactile-card rounded-2xl bg-[#FEF3C7] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold text-[#1C1917]">
                <Lock className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                <p>
                  <span className="font-extrabold">Guest Preview:</span> Unit 1 (Chaah te Salaam) is
                  unlocked for you to try. Sign in free to unlock Units 2–{units.length} and save your progress.
                </p>
              </div>
              {onRequireAuth && (
                <button
                  type="button"
                  onClick={onRequireAuth}
                  className="tactile-btn rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white min-h-[44px] px-4 py-2 text-xs font-extrabold whitespace-nowrap shrink-0"
                >
                  Sign Up / Log In Free
                </button>
              )}
            </div>
          )}

          {/* Course Stages Filter (Short non-truncating labels) */}
          <div className="tactile-card rounded-2xl bg-[#FFFFFF] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-[#BE185D]" aria-hidden="true" />
                <h2 className="text-sm font-black text-[#1C1917]">
                  Course Stages (Basics → Adab)
                </h2>
              </div>
              <span className="text-xs font-extrabold tabular-nums text-[#0F766E]">
                {completedCount}/{totalLessons} lessons done
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  setSelectedLevel('all');
                }}
                className={`tactile-tile rounded-xl min-h-[50px] px-3 py-2 text-start transition-colors ${
                  selectedLevel === 'all'
                    ? 'bg-[#1C1917] text-white'
                    : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                }`}
              >
                <span className="block text-xs font-extrabold">All</span>
                <span className="block text-xs font-bold tabular-nums mt-0.5">
                  {completedCount}/{totalLessons}
                </span>
              </button>

              {COURSE_LEVELS.map((lvl) => {
                const tierUnits = units.filter((u) => u.level === lvl.id);
                const tierLessons = tierUnits.flatMap((u) => u.lessons);
                const tierDone = tierLessons.filter((l) =>
                  completedLessons.includes(l.id)
                ).length;
                const isSelected = selectedLevel === lvl.id;

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setSelectedLevel(lvl.id);
                    }}
                    className={`tactile-tile rounded-xl min-h-[50px] px-3 py-2 text-start transition-colors ${
                      isSelected
                        ? 'bg-[#DB2777] text-white'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <span className="block text-xs font-extrabold">
                      {lvl.shortLabel}
                    </span>
                    <span className="block text-xs font-bold tabular-nums mt-0.5">
                      {tierDone}/{tierLessons.length}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeLevelMeta && (
              <p className="text-xs font-bold text-[#57534E] pt-1">
                <span className="font-extrabold text-[#1C1917]">{activeLevelMeta.title}:</span>{' '}
                {activeLevelMeta.subtitle}
              </p>
            )}
          </div>

          {/* Units along the GT Road */}
          {visibleUnits.map((unit) => {
            const accent = UNIT_STYLES[unit.accentColor];
            const unitCompletedCount = unit.lessons.filter((l) =>
              completedLessons.includes(l.id)
            ).length;
            const stickerUnlocked = unlockedStickers.includes(unit.sticker.id);
            const grammarOpen = Boolean(openGrammarUnits[unit.id]);
            const isUnitLocked = isGuest && unit.id !== 'unit-1';

            return (
              <section
                key={unit.id}
                aria-labelledby={`unit-title-${unit.id}`}
                className="flex flex-col gap-5"
              >
                {/* Unit Header Banner */}
                <div className="tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF]">
                  <div
                    className={`${
                      isUnitLocked ? 'bg-[#E5E7EB] text-[#374151]' : `${accent.bannerBg} ${accent.bannerText}`
                    } px-5 py-4 border-b-2 border-[#1C1917] flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                  >
                    <div className="flex items-center gap-3">
                      <PhoolPattiCorner className="hidden md:block bg-[#FFFFFF]/90 rounded-xl p-1 border border-[#1C1917]/30" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider opacity-90">
                          {isUnitLocked && <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                          <span>Unit {unit.order}</span>
                          <span aria-hidden="true">·</span>
                          <span>{unit.levelLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{unit.routeSegment}</span>
                        </div>
                        <h2
                          id={`unit-title-${unit.id}`}
                          className="text-xl sm:text-2xl font-black mt-0.5"
                        >
                          {unit.title}
                        </h2>
                      </div>
                    </div>
                    <div className="text-end overflow-visible">
                      <p
                        dir="rtl"
                        lang="pa-Arab"
                        className="nastaliq-compact text-xl sm:text-2xl font-normal"
                      >
                        {unit.punjabiTitle}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 sm:px-5 py-3.5 bg-[#FFFBEB] space-y-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[#57534E] font-semibold">{unit.description}</p>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {isUnitLocked ? (
                          <button
                            type="button"
                            onClick={onRequireAuth}
                            className="tactile-tile rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white min-h-[44px] px-3.5 py-2 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Sign In to Unlock</span>
                          </button>
                        ) : (
                          <span className="text-xs font-extrabold tabular-nums text-[#1C1917] whitespace-nowrap">
                            {unitCompletedCount}/{unit.lessons.length} lessons ·{' '}
                            <span className={stickerUnlocked ? 'text-[#15803D]' : 'text-[#57534E]'}>
                              {stickerUnlocked ? 'Sticker unlocked' : 'Sticker locked'}
                            </span>
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => toggleGrammar(unit.id)}
                          aria-expanded={grammarOpen}
                          className="tactile-tile rounded-xl bg-[#FFFFFF] min-h-[44px] px-3 py-2 text-xs font-extrabold text-[#1C1917] inline-flex items-center gap-1.5 hover:bg-[#FEF3C7]"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                          <span>Grammar Notes</span>
                          {grammarOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>

                    {grammarOpen && (
                      <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#1C1917]/20 p-3.5 text-xs sm:text-sm text-[#1C1917] leading-relaxed">
                        <span className="font-extrabold text-[#BE185D] block mb-1">
                          Unit {unit.order} Grammar &amp; Usage Key:
                        </span>
                        <p>{unit.grammarSummary}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Winding GT Road Lesson Nodes */}
                <div className="relative py-2 flex flex-col items-center gap-5 sm:gap-6">
                  <div
                    aria-hidden="true"
                    className={`hidden sm:block absolute top-4 bottom-4 left-1/2 -translate-x-1/2 w-1 border-r-4 border-dashed ${
                      isUnitLocked ? 'border-[#57534E]/30' : accent.highwayBorder
                    } pointer-events-none`}
                  />

                  {unit.lessons.map((lesson, idx) => {
                    const isDone = completedLessons.includes(lesson.id);
                    const crowns = lessonCrowns[lesson.id] ?? 0;
                    const isNext = !isUnitLocked && nextLesson.id === lesson.id;
                    const offsetClass =
                      idx % 3 === 0
                        ? 'sm:-translate-x-10'
                        : idx % 3 === 1
                        ? 'sm:translate-x-10'
                        : 'sm:translate-x-0';

                    return (
                      <div
                        key={lesson.id}
                        className={`relative z-10 w-full max-w-md transition-transform ${offsetClass}`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            playSoftTapFeedback('tap', soundMuted);
                            if (isUnitLocked) {
                              onRequireAuth?.();
                            } else {
                              onStartLesson(lesson);
                            }
                          }}
                          aria-label={
                            isUnitLocked
                              ? `${lesson.title} — Locked in guest mode. Sign in to unlock.`
                              : lesson.title
                          }
                          className={`w-full text-start tactile-btn rounded-2xl p-4 sm:p-5 flex flex-col min-[420px]:flex-row min-[420px]:items-center justify-between gap-3 sm:gap-4 ${
                            isUnitLocked
                              ? 'bg-[#F3F4F6] opacity-90 hover:opacity-100'
                              : isDone
                              ? 'bg-[#DCFCE7]'
                              : isNext
                              ? 'bg-[#FEF3C7] ring-4 ring-[#EA580C]/30'
                              : 'bg-[#FFFFFF] hover:bg-[#FFFBEB]'
                          }`}
                        >
                          <div className="flex items-start gap-3 sm:gap-4 min-w-0 flex-1 overflow-visible">
                            {/* GT Road Milestone Emblem */}
                            <div
                              className={`w-11 h-11 sm:w-12 sm:h-12 rounded-xl border-2 border-[#1C1917] flex items-center justify-center shrink-0 font-black text-sm tabular-nums ${
                                isUnitLocked
                                  ? 'bg-[#E5E7EB] text-[#4B5563]'
                                  : isDone
                                  ? 'bg-[#16A34A] text-white'
                                  : isNext
                                  ? 'bg-[#EA580C] text-white'
                                  : accent.nodeBg
                              }`}
                            >
                              {isUnitLocked ? (
                                <Lock className="w-5 h-5" aria-hidden="true" />
                              ) : isDone ? (
                                <Check className="w-6 h-6 stroke-[3]" aria-hidden="true" />
                              ) : (
                                <span>
                                  {unit.order}.{lesson.order}
                                </span>
                              )}
                            </div>

                            <div className="min-w-0 flex-1 overflow-visible">
                              <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#57534E]">
                                <MapPin className="w-3.5 h-3.5 text-[#0D9488] shrink-0" aria-hidden="true" />
                                <span className="truncate">{lesson.landmark}</span>
                              </div>
                              <h3 className="text-base sm:text-lg font-extrabold text-[#1C1917] mt-0.5">
                                {lesson.title}
                              </h3>
                              {(() => {
                                const leadPhrase = PHRASE_MAP[lesson.exercises[0]?.phraseId ?? ''];
                                const v = leadPhrase
                                  ? dialect === 'majhi'
                                    ? leadPhrase.majhi
                                    : leadPhrase.pothohari
                                  : null;
                                return v ? (
                                  <NastaliqText
                                    voweled={v.shahmukhiVoweled}
                                    plain={v.shahmukhiPlain}
                                    roman={v.roman}
                                    scaffolding={scaffolding}
                                    size="sm"
                                    className="mt-1"
                                  />
                                ) : (
                                  <NastaliqText
                                    voweled={lesson.punjabiTitle}
                                    plain={lesson.punjabiTitlePlain}
                                    scaffolding={scaffolding}
                                    size="sm"
                                    hideRoman
                                    className="mt-1"
                                  />
                                );
                              })()}
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#57534E] font-bold mt-1.5 tabular-nums">
                                <span>{lesson.exercises.length} drills</span>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#EA580C]">+{lesson.rewardMohars} Mohars</span>
                                {crowns > 0 && !isUnitLocked && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="inline-flex items-center gap-1 text-[#B45309]">
                                      <Crown className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                                      {crowns} · {getCrownTierLabel(crowns)}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`self-end min-[420px]:self-center text-xs font-extrabold px-3.5 py-2 rounded-xl border-2 border-[#1C1917] shrink-0 whitespace-nowrap inline-flex items-center gap-1 ${
                              isUnitLocked
                                ? 'bg-[#FFFFFF] text-[#4B5563]'
                                : isDone
                                ? 'bg-[#FFFFFF] text-[#15803D]'
                                : isNext
                                ? 'bg-[#EA580C] text-white'
                                : 'bg-[#FFFBEB] text-[#1C1917]'
                            }`}
                          >
                            {isUnitLocked ? (
                              <>
                                <Lock className="w-3 h-3" aria-hidden="true" />
                                <span>Locked</span>
                              </>
                            ) : isDone ? (
                              'Replay'
                            ) : isNext ? (
                              'Start'
                            ) : (
                              'Open'
                            )}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>

                <PhoolPattiDivider />
              </section>
            );
          })}
        </div>

        {/* Right Companion Column */}
        <aside className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24">
          {/* Ustad Welcome & Cultural Card */}
          <div className="tactile-card rounded-3xl bg-[#FFFFFF] overflow-hidden">
            <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
            <div className="p-5 space-y-4">
              <UstadMascot
                mood="toast"
                size="md"
                caption="Aao jee! Ik cup chaah te 5 minute Shahmukhi!"
              />

              <div className="pt-3 border-t border-[#1C1917]/15 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl bg-[#FFFBEB] border border-[#1C1917]/20 py-2">
                  <p className="text-xs font-extrabold text-[#57534E]">Lessons</p>
                  <p className="text-lg font-black tabular-nums text-[#1C1917]">
                    {completedCount}/{totalLessons}
                  </p>
                </div>
                <div className="rounded-xl bg-[#FEF3C7] border border-[#1C1917]/20 py-2">
                  <p className="text-xs font-extrabold text-[#57534E]">Streak</p>
                  <p className="text-lg font-black tabular-nums text-[#EA580C]">
                    {streakDays}d
                  </p>
                </div>
                <div className="rounded-xl bg-[#CCFBF1] border border-[#1C1917]/20 py-2">
                  <p className="text-xs font-extrabold text-[#57534E]">Mohars</p>
                  <p className="text-lg font-black tabular-nums text-[#0F766E]">
                    {mohars}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Spaced Repetition Review Deck Shortcut */}
          <div className="tactile-card rounded-3xl bg-[#FFFBEB] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-[#1C1917]">
                FSRS Review Deck
              </h3>
              <span className="text-xs font-mono font-bold tabular-nums text-[#0F766E]">
                {dueCount} due now
              </span>
            </div>
            <p className="text-sm text-[#57534E] leading-relaxed">
              {dueCount > 0
                ? 'Phrases you practiced or missed are ready at their optimal memory interval.'
                : 'Ajj da kam mukk gaya! Hun samosa khao.'}
            </p>
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                onOpenReview();
              }}
              className="w-full tactile-tile rounded-xl bg-[#0F766E] hover:bg-[#0D9488] text-white min-h-[44px] px-4 py-2.5 text-sm font-extrabold"
            >
              {dueCount > 0 ? `Review ${dueCount} Cards` : 'Browse All Phrases'}
            </button>
          </div>

          {/* Script Lab Shortcut */}
          <div className="tactile-card rounded-3xl bg-[#FFFFFF] p-5 space-y-3 overflow-visible">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-black text-[#1C1917]">
                Shahmukhi Script Lab
              </h3>
              <BookOpen className="w-4 h-4 text-[#BE185D]" aria-hidden="true" />
            </div>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Inspect how Punjabi letters like{' '}
              <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg font-bold text-[#BE185D] px-1">
                ݨ
              </span>{' '}
              and{' '}
              <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-lg font-bold text-[#BE185D] px-1">
                ݪ
              </span>{' '}
              connect in initial, medial, and final positions.
            </p>
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                onOpenScriptLab();
              }}
              className="w-full tactile-tile rounded-xl bg-[#FCE7F3] hover:bg-[#FBCFE8] text-[#BE185D] min-h-[44px] px-4 py-2.5 text-sm font-extrabold"
            >
              Open Script Reference
            </button>
          </div>

          {/* Ustad's Rotating Chai-Table Humor & Proverb */}
          {(() => {
            const activeProverb = CHAI_TABLE_PROVERBS[proverbIdx];
            const proverbVariant = dialect === 'majhi' ? activeProverb.majhi : activeProverb.pothohari;
            return (
              <div className="tactile-card rounded-3xl bg-[#FEF3C7] p-5 space-y-3 overflow-visible">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Smile className="w-4 h-4 text-[#EA580C]" aria-hidden="true" />
                    <h3 className="text-base font-black text-[#1C1917]">
                      Chai-Table Wit
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setProverbIdx((i) => (i + 1) % CHAI_TABLE_PROVERBS.length);
                    }}
                    className="tactile-tile rounded-xl bg-[#FFFFFF] min-h-[44px] px-3 py-1.5 text-xs font-extrabold text-[#EA580C] inline-flex items-center gap-1.5 hover:bg-[#FFFBEB]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Next</span>
                  </button>
                </div>
                <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#1C1917]/20 p-3 overflow-visible">
                  <NastaliqText
                    voweled={proverbVariant.voweled}
                    plain={proverbVariant.plain}
                    roman={proverbVariant.roman}
                    scaffolding={scaffolding}
                    size="sm"
                  />
                  <p className="text-xs font-semibold text-[#57534E] mt-1.5">
                    “{activeProverb.english}”
                  </p>
                </div>
              </div>
            );
          })()}

          {/* Next Truck Art Sticker Preview */}
          <TruckArtStickerCard
            sticker={nextLockedUnit.sticker}
            unlocked={unlockedStickers.includes(nextLockedUnit.sticker.id)}
            scaffolding={scaffolding}
            mohars={mohars}
            unlockCost={STICKER_UNLOCK_COST}
            onUnlockWithMohars={() => {
              playSoftTapFeedback('tap', soundMuted);
              onUnlockStickerWithMohars(nextLockedUnit.sticker.id);
            }}
          />

          {/* Quiet Progress Reset */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={onResetProgress}
              className="tactile-tile rounded-xl bg-[#FFFFFF] min-h-[44px] px-3.5 py-2 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#57534E] hover:bg-[#FEE2E2] hover:text-[#DC2626] transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Reset saved progress</span>
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
