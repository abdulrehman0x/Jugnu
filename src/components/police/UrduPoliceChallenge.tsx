import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ShieldAlert,
  ShieldCheck,
  Mic,
  MicOff,
  Search,
  Sparkles,
  Copy,
  Check,
  Wand2,
  RotateCcw,
  Lightbulb,
  BookOpen,
  AlertTriangle,
  Stamp,
  Music,
  Coins,
} from 'lucide-react';
import {
  playSoftDholCompletion,
  playSoftTapFeedback,
} from '../../lib/soundEffects';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import {
  PURITY_CHALLENGE_PROMPTS,
  PurityChallengePrompt,
  URDU_TO_PUNJABI_RULES,
  ViolationCategory,
  getDialectReplacement,
} from '../../data/urduPoliceRules';
import {
  PurityInspectionReport,
  inspectPunjabiPurity,
} from '../../lib/urduPoliceEngine';
import { NastaliqText } from '../shahmukhi/NastaliqText';
import { UstadMascot } from '../heritage/UstadMascot';
import { PhoolPattiDivider } from '../heritage/TruckArtFrame';
import {
  FeedbackPersona,
  generatePersonaFeedback,
} from '../../lib/personaFeedbackEngine';
import {
  PersonaRoastCard,
  PersonaSelectorBar,
} from '../feedback/PersonaFeedbackPanel';

interface UrduPoliceChallengeProps {
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  persona: FeedbackPersona;
  soundMuted?: boolean;
  onChangePersona: (p: FeedbackPersona) => void;
  onEarnMohars?: (amount: number) => void;
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

const CATEGORY_FILTERS: Array<'All' | ViolationCategory> = [
  'All',
  'Pronoun & Grammar',
  'Connector & Filler',
  'Daily Noun',
  'Verb & Tense',
  'Adjective & Adverb',
];

export const UrduPoliceChallenge: React.FC<UrduPoliceChallengeProps> = ({
  dialect,
  scaffolding,
  persona,
  soundMuted = false,
  onChangePersona,
  onEarnMohars,
}) => {
  const [selectedPromptId, setSelectedPromptId] = useState<string>(
    PURITY_CHALLENGE_PROMPTS[0].id
  );
  const [inputText, setInputText] = useState<string>('');
  const [showHints, setShowHints] = useState<boolean>(true);
  const [report, setReport] = useState<PurityInspectionReport | null>(null);
  const [selectedRuleId, setSelectedRuleId] = useState<string | null>(null);
  const [copiedFix, setCopiedFix] = useState(false);
  const [dholCaption, setDholCaption] = useState<string | null>(null);

  // Session telemetry
  const [inspectionsCount, setInspectionsCount] = useState(0);
  const [cleanChitsCount, setCleanChitsCount] = useState(0);
  const [bestScore, setBestScore] = useState<number | null>(null);
  const [rewardedPromptIds, setRewardedPromptIds] = useState<string[]>([]);

  // Web Speech API state
  const speechSupported = useMemo(() => getSpeechRecognitionCtor() !== null, []);
  const [speechLang, setSpeechLang] = useState<'en-PK' | 'ur-PK'>('en-PK');
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  // Rulebook explorer
  const [showRulebook, setShowRulebook] = useState(false);
  const [ruleSearch, setRuleSearch] = useState('');
  const [ruleCategory, setRuleCategory] = useState<'All' | ViolationCategory>('All');

  const activePrompt: PurityChallengePrompt =
    PURITY_CHALLENGE_PROMPTS.find((p) => p.id === selectedPromptId) ??
    PURITY_CHALLENGE_PROMPTS[0];

  // Live re-inspect if user toggles dialect while viewing a report
  useEffect(() => {
    if (report && report.originalText.trim()) {
      setReport(inspectPunjabiPurity(report.originalText, dialect));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dialect]);

  // Clean up speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const runInspection = (textToCheck: string) => {
    const trimmed = textToCheck.trim();
    if (!trimmed) {
      setReport(null);
      setDholCaption(null);
      return;
    }

    const nextReport = inspectPunjabiPurity(textToCheck, dialect);
    setReport(nextReport);
    setSelectedRuleId(nextReport.violations[0]?.rule.id ?? null);

    if (nextReport.verdictTier !== 'unrecognized') {
      setInspectionsCount((c) => c + 1);
      setBestScore((prev) =>
        prev === null ? nextReport.purityScore : Math.max(prev, nextReport.purityScore)
      );

      if (nextReport.verdictTier === 'clean') {
        const played = playSoftDholCompletion(soundMuted);
        setDholCaption(
          played
            ? 'Soft Punjabi dhol beat played — Clean Chit!'
            : 'Dhol celebration sound muted (unmute in top bar).'
        );
        setCleanChitsCount((c) => c + 1);
        if (!rewardedPromptIds.includes(activePrompt.id)) {
          setRewardedPromptIds((prev) => [...prev, activePrompt.id]);
          onEarnMohars?.(10);
        }
      } else {
        setDholCaption(null);
        playSoftTapFeedback('wrong', soundMuted);
      }
    } else {
      setDholCaption(null);
      playSoftTapFeedback('tap', soundMuted);
    }
  };

  const handleSelectPrompt = (prompt: PurityChallengePrompt) => {
    playSoftTapFeedback('tap', soundMuted);
    if (isListening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      setInterimTranscript('');
    }
    setSelectedPromptId(prompt.id);
    setInputText('');
    setReport(null);
    setSelectedRuleId(null);
    setDholCaption(null);
    setSpeechError(null);
  };

  const handleTestMixedSample = () => {
    setInputText(activePrompt.mixedSample);
    runInspection(activePrompt.mixedSample);
  };

  const handleTestPureSample = () => {
    const sample =
      dialect === 'majhi'
        ? activePrompt.pureSampleMajhi
        : activePrompt.pureSamplePothohari;
    setInputText(sample);
    runInspection(sample);
  };

  const handleApplyAutoFix = () => {
    if (!report) return;
    setInputText(report.correctedText);
    runInspection(report.correctedText);
  };

  const handleCopyPureFix = async () => {
    if (!report) return;
    playSoftTapFeedback('tap', soundMuted);
    try {
      await navigator.clipboard.writeText(report.correctedText);
      setCopiedFix(true);
      window.setTimeout(() => setCopiedFix(false), 1800);
    } catch {
      setCopiedFix(true);
      window.setTimeout(() => setCopiedFix(false), 1800);
    }
  };

  const handleToggleSpeech = () => {
    playSoftTapFeedback('tap', soundMuted);
    if (isListening) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      setInterimTranscript('');
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError(
        'Voice input (Web Speech API) is unavailable in this browser. Type your Punjabi response directly in the box below.'
      );
      return;
    }

    setSpeechError(null);
    try {
      const recognition = new Ctor();
      const isMobileSpeech =
        typeof navigator !== 'undefined' &&
        /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
      recognition.lang = speechLang;
      // Avoid Android Chrome duplicate interim/final transcript loops
      recognition.continuous = !isMobileSpeech;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let finalAdd = '';
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const piece = event.results[i][0]?.transcript ?? '';
          if (event.results[i].isFinal) {
            finalAdd += piece + ' ';
          } else {
            interim += piece;
          }
        }

        if (finalAdd) {
          setInputText((prev) => {
            const sep = prev.trim() && !prev.endsWith(' ') ? ' ' : '';
            return (prev + sep + finalAdd).trimStart();
          });
        }
        setInterimTranscript(interim);
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setSpeechError(
            'Microphone access was blocked. Allow microphone permission or type your Punjabi response directly.'
          );
        } else if (event.error === 'no-speech') {
          setSpeechError('No speech detected—tap Speak Response and try again.');
        } else {
          setSpeechError(
            `Voice check interrupted (${event.error}). You can edit or type your response below.`
          );
        }
        setIsListening(false);
        setInterimTranscript('');
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      setSpeechError(
        'Could not start browser voice recognition. Please type your Punjabi response directly.'
      );
      setIsListening(false);
    }
  };

  const filteredRules = useMemo(() => {
    const query = ruleSearch.trim().toLowerCase();
    return URDU_TO_PUNJABI_RULES.filter((rule) => {
      if (ruleCategory !== 'All' && rule.category !== ruleCategory) return false;
      if (!query) return true;
      return (
        rule.urduWord.toLowerCase().includes(query) ||
        rule.urduRomanVariants.some((v) => v.includes(query)) ||
        rule.urduScriptVariants.some((s) => s.includes(query)) ||
        rule.punjabiMajhiRoman.toLowerCase().includes(query) ||
        rule.punjabiPothohariRoman.toLowerCase().includes(query)
      );
    });
  }, [ruleSearch, ruleCategory]);

  const activeSelectedViolation = useMemo(() => {
    if (!report || !selectedRuleId) return null;
    return report.violations.find((v) => v.rule.id === selectedRuleId) ?? null;
  }, [report, selectedRuleId]);

  const wordCount = inputText.trim() ? inputText.trim().split(/\s+/).length : 0;

  const personaReaction = useMemo(() => {
    if (!report || report.verdictTier === 'unrecognized') return null;
    return generatePersonaFeedback({
      persona,
      score: report.purityScore,
      dialect,
      detectedUrduWords: report.violations.map((v) => v.matchedText),
      suggestedSwaps: report.violations.map((v) => ({
        urdu: v.matchedText,
        punjabi: v.replacementRoman.split('/')[0].trim(),
      })),
      context: 'urdu_police',
    });
  }, [report, persona, dialect]);

  return (
    <div className="space-y-7">
      {/* HERO CHECKPOINT BANNER */}
      <section className="tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB]">
        <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
        <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Urdu Police · Code-Switch Detector</span>
              <span className="text-[#1C1917]/35" aria-hidden="true">·</span>
              <span className="text-[#0F766E]">
                {dialect === 'majhi' ? 'Majhi Checkpoint' : 'Pothohari Checkpoint'}
              </span>
              <span className="text-[#1C1917]/35" aria-hidden="true">·</span>
              <span className="text-[#57534E] font-mono tabular-nums">
                {URDU_TO_PUNJABI_RULES.length} Active Rules
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#1C1917] tracking-tight">
              Punjabi Purity Check &amp; Challan Booth
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              Most Pakistanis slip Urdu fillers like <span className="font-bold text-[#1C1917]">kya, hai, lekin, acha, bohat</span> into
              everyday Punjabi. Type or speak your answer below—Inspector Ustad will calculate your
              Punjabi Purity Score and issue a witty Challan for any Urdu slip!
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-extrabold text-[#1C1917] font-mono tabular-nums">
              <span>Inspections: {inspectionsCount}</span>
              <span className="text-[#1C1917]/30" aria-hidden="true">·</span>
              <span className="text-[#15803D]">Clean Chits: {cleanChitsCount}</span>
              <span className="text-[#1C1917]/30" aria-hidden="true">·</span>
              <span className="text-[#EA580C]">
                Best Purity: {bestScore !== null ? `${bestScore}%` : '—'}
              </span>
            </div>
          </div>

          <UstadMascot
            mood={personaReaction?.mascotMood ?? report?.mascotMood ?? 'idle'}
            persona={persona}
            size="md"
            caption={
              personaReaction
                ? `“${personaReaction.romanPunjabi}”`
                : report
                ? 'Type or speak Roman Punjabi or Shahmukhi so I can inspect it!'
                : 'Halt! Let’s see how pure your Punjabi really is.'
            }
          />
        </div>
        <div className="px-5 sm:px-6 py-3 border-t-2 border-[#1C1917]/15 bg-[#FFFFFF]">
          <PersonaSelectorBar
            persona={persona}
            onChangePersona={onChangePersona}
            soundMuted={soundMuted}
            label="Choose Your Punjabi Critic"
          />
        </div>
      </section>

      {/* PROMPT SELECTOR & CHALLENGE BOOTH */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Prompt Picker & Input Workbench */}
        <div className="lg:col-span-7 space-y-5">
          {/* Prompt Picker */}
          <div className="tactile-card rounded-3xl p-5 sm:p-6 bg-[#FFFFFF] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-black text-[#1C1917]">
                  1. Pick an Everyday Punjabi Scenario
                </h2>
                <p className="text-xs font-semibold text-[#57534E]">
                  Score 95%+ with zero Urdu fines to earn +10 Mohars per scenario
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  setShowHints((h) => !h);
                }}
                className="tactile-tile rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] px-3 min-h-[44px] text-xs font-extrabold text-[#1C1917] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Lightbulb className="w-3.5 h-3.5 text-[#D97706]" aria-hidden="true" />
                <span>{showHints ? 'Hide Swaps Hint' : 'Show Swaps Hint'}</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {PURITY_CHALLENGE_PROMPTS.map((prompt) => {
                const isSelected = prompt.id === activePrompt.id;
                const isPassed = rewardedPromptIds.includes(prompt.id);
                return (
                  <button
                    key={prompt.id}
                    type="button"
                    onClick={() => handleSelectPrompt(prompt)}
                    className={`tactile-tile rounded-xl px-3 min-h-[44px] text-xs font-extrabold whitespace-nowrap transition-colors inline-flex items-center gap-1.5 ${
                      isSelected
                        ? 'bg-[#1C1917] text-[#FEF3C7]'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <span>{prompt.title}</span>
                    {isPassed && (
                      <Check
                        className={`w-3.5 h-3.5 ${
                          isSelected ? 'text-[#F59E0B]' : 'text-[#16A34A]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Active Prompt Brief */}
            <div className="rounded-2xl border-2 border-[#1C1917] bg-[#FFFBEB] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
                <span>{activePrompt.situation}</span>
                {rewardedPromptIds.includes(activePrompt.id) && (
                  <span className="text-[#16A34A]">Clean Chit Earned</span>
                )}
              </div>
              <p className="text-base sm:text-lg font-black text-[#1C1917]">
                “{activePrompt.promptText}”
              </p>

              {showHints && (
                <div className="pt-2 border-t border-[#1C1917]/15">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E] mb-2">
                    Watch out for these Urdu traps ({dialect === 'majhi' ? 'Majhi' : 'Pothohari'}):
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {activePrompt.hintWords.map((hw) => (
                      <div
                        key={hw.avoidUrdu}
                        className="rounded-xl border border-[#1C1917]/30 bg-[#FFFFFF] px-2.5 py-1.5 text-xs"
                      >
                        <div className="text-[#DC2626] font-bold line-through">
                          {hw.avoidUrdu}
                        </div>
                        <div className="text-[#0F766E] font-black">
                          → {dialect === 'majhi' ? hw.useMajhi : hw.usePothohari}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Input + Web Speech API Booth */}
          <div className="tactile-card rounded-3xl p-5 sm:p-6 bg-[#FFFFFF] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base sm:text-lg font-black text-[#1C1917]">
                  2. Type or Speak Your Punjabi Response
                </h2>
                <p className="text-xs font-semibold text-[#57534E]">
                  Accepts Roman Punjabi (e.g. “Main huṇe aa rya aan”) or Shahmukhi script
                </p>
              </div>
              <span className="text-xs font-extrabold font-mono text-[#57534E] tabular-nums">
                {wordCount} {wordCount === 1 ? 'word' : 'words'}
              </span>
            </div>

            {/* Voice Recognition Toolbar */}
            <div className="rounded-2xl border-2 border-[#1C1917]/25 bg-[#FFFBEB] p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleSpeech}
                  className={`tactile-tile rounded-xl px-3.5 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                    isListening
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-[#0F766E] text-white hover:bg-[#0D5F58]'
                  }`}
                >
                  {isListening ? (
                    <>
                      <MicOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Stop Listening</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Speak Response</span>
                    </>
                  )}
                </button>

                <div
                  role="group"
                  aria-label="Speech recognition script mode"
                  className="inline-flex rounded-xl border-2 border-[#1C1917]/30 bg-[#FFFFFF] p-0.5 gap-0.5"
                >
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setSpeechLang('en-PK');
                    }}
                    className={`rounded-lg px-2.5 min-h-[40px] text-xs font-bold whitespace-nowrap transition-colors ${
                      speechLang === 'en-PK'
                        ? 'bg-[#1C1917] text-[#FEF3C7]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Roman Voice
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setSpeechLang('ur-PK');
                    }}
                    className={`rounded-lg px-2.5 min-h-[40px] text-xs font-bold whitespace-nowrap transition-colors ${
                      speechLang === 'ur-PK'
                        ? 'bg-[#1C1917] text-[#FEF3C7]'
                        : 'text-[#57534E] hover:text-[#1C1917]'
                    }`}
                  >
                    Script Voice
                  </button>
                </div>
              </div>

              <span className="text-xs font-semibold text-[#57534E]">
                {isListening
                  ? 'Microphone active · speak naturally'
                  : speechSupported
                  ? 'Web Speech API ready'
                  : 'Browser voice unavailable · type below'}
              </span>
            </div>

            {speechError && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-xl border-2 border-[#F59E0B] bg-[#FEF3C7] px-3.5 py-2 text-xs font-bold text-[#92400E] flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{speechError}</span>
              </div>
            )}

            <div className="relative">
              <label htmlFor="urdu-police-input" className="sr-only">
                Your Punjabi response
              </label>
              <textarea
                id="urdu-police-input"
                dir="auto"
                rows={4}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    runInspection(inputText);
                  }
                }}
                placeholder="Type here... e.g. Yaar main late aan par chaah laazmi pini ae!"
                className="w-full rounded-2xl border-2 border-[#1C1917] bg-[#FFFBEB] px-4 py-3 text-sm sm:text-base font-medium text-[#1C1917] placeholder:text-[#57534E]/70 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
              {interimTranscript && (
                <p className="mt-1.5 text-xs font-bold text-[#0F766E]">
                  Hearing: “{interimTranscript}”
                </p>
              )}
            </div>

            {/* Action Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleTestMixedSample}
                  className="tactile-tile rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] px-3 min-h-[44px] text-xs font-extrabold text-[#1C1917] whitespace-nowrap"
                >
                  Try Mixed Urdu Slip
                </button>
                <button
                  type="button"
                  onClick={handleTestPureSample}
                  className="tactile-tile rounded-xl bg-[#CCFBF1] hover:bg-[#99F6E4] px-3 min-h-[44px] text-xs font-extrabold text-[#0F766E] whitespace-nowrap"
                >
                  Try Pure {dialect === 'majhi' ? 'Majhi' : 'Pothohari'}
                </button>
                {inputText && (
                  <button
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setInputText('');
                      setReport(null);
                      setSelectedRuleId(null);
                      setDholCaption(null);
                    }}
                    className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEE2E2] px-3 min-h-[44px] text-xs font-extrabold text-[#57534E] hover:text-[#DC2626] inline-flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                disabled={!inputText.trim()}
                onClick={() => runInspection(inputText)}
                className="w-full sm:w-auto min-h-[48px] tactile-btn rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white px-5 py-2.5 text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
              >
                <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Inspect Punjabi Purity</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right: Live Inspection Scorecard & Challan Ticket */}
        <div className="lg:col-span-5 space-y-5">
          <AnimatePresence mode="wait">
            {!report ? (
              <motion.div
                key="empty-challan"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB] text-center"
              >
                <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
                <div className="p-6 space-y-4">
                  <div className="mx-auto w-14 h-14 rounded-2xl border-2 border-[#1C1917] bg-[#FEF3C7] flex items-center justify-center">
                    <Stamp className="w-7 h-7 text-[#EA580C]" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg font-black text-[#1C1917]">
                      Challan Pad Ready
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-[#57534E] leading-relaxed">
                      Write or speak your answer to the scenario, or tap{' '}
                      <span className="font-extrabold text-[#1C1917]">“Try Mixed Urdu Slip”</span>{' '}
                      to watch the Urdu Police catch sneaky code-switches live!
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#1C1917]/15 text-xs font-bold text-[#0F766E]">
                    Detects both Roman script (“lekin”, “bohat”) &amp; Urdu script (“لیکن”, “بہت”)
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key={`${report.challanNumber}-${report.purityScore}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="space-y-5"
              >
                {/* CHALLAN / CLEARANCE TICKET CARD */}
                <div className="tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF] relative">
                  <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />

                  {/* Ticket Header Band */}
                  <div
                    className={`px-5 py-3.5 border-b-2 border-[#1C1917] flex items-center justify-between gap-2 ${
                      report.verdictTier === 'clean'
                        ? 'bg-[#16A34A] text-white'
                        : report.verdictTier === 'warning'
                        ? 'bg-[#F59E0B] text-[#1C1917]'
                        : report.verdictTier === 'unrecognized'
                        ? 'bg-[#57534E] text-white'
                        : 'bg-[#DC2626] text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {report.verdictTier === 'clean' ? (
                        <ShieldCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldAlert className="w-5 h-5 shrink-0" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-black uppercase tracking-wider truncate">
                          {report.verdictTier === 'clean'
                            ? 'CLEARANCE CERTIFICATE'
                            : report.verdictTier === 'unrecognized'
                            ? 'CHECKPOINT HOLD'
                            : 'URDU POLICE CHALLAN (TICKET)'}
                        </p>
                        <p className="text-xs font-mono tabular-nums">
                          Ticket #{report.challanNumber} ·{' '}
                          {dialect === 'majhi' ? 'Lahore Sector' : 'Pindi Sector'}
                        </p>
                      </div>
                    </div>

                    {report.verdictTier !== 'unrecognized' && (
                      <div className="text-right shrink-0">
                        <p className="text-xl sm:text-2xl font-black font-mono tabular-nums leading-none">
                          {report.purityScore}%
                        </p>
                        <p className="text-xs font-bold uppercase tracking-wider">Purity Score</p>
                      </div>
                    )}
                  </div>

                  {/* Ticket Body */}
                  <div className="p-5 space-y-4">
                    {/* Purity Bar */}
                    {report.verdictTier !== 'unrecognized' && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-extrabold text-[#1C1917] font-mono tabular-nums">
                          <span>Punjabi Purity Meter</span>
                          <span>
                            {report.violationInstancesCount === 0
                              ? '0 Urdu Fines'
                              : `${report.violationInstancesCount} Urdu ${
                                  report.violationInstancesCount === 1 ? 'Fine' : 'Fines'
                                } · Rs. ${report.totalFinePkr}`}
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-valuenow={report.purityScore}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label="Punjabi Purity Score"
                          className="h-3.5 w-full rounded-full border-2 border-[#1C1917] bg-[#FEF3C7] overflow-hidden"
                        >
                          <div
                            className={`h-full transition-all duration-300 ${
                              report.purityScore >= 95
                                ? 'bg-[#16A34A]'
                                : report.purityScore >= 75
                                ? 'bg-[#F59E0B]'
                                : 'bg-[#DC2626]'
                            }`}
                            style={{ width: `${report.purityScore}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {/* Verdict Headline */}
                    <div className="space-y-1">
                      <h3 className="text-base sm:text-lg font-black text-[#1C1917]">
                        {report.verdictHeadline}
                      </h3>
                      <p className="text-xs sm:text-sm font-medium text-[#57534E] leading-relaxed">
                        {report.verdictSubtitle}
                      </p>
                    </div>

                    {/* Itemized Challan Violations */}
                    {report.violations.length > 0 && (
                      <div className="space-y-2.5 pt-2 border-t-2 border-dashed border-[#1C1917]/20">
                        <p className="text-xs font-extrabold uppercase tracking-wider text-[#DC2626]">
                          {report.violationInstancesCount} Urdu{' '}
                          {report.violationInstancesCount === 1 ? 'Fine' : 'Fines'} Listed on
                          Challan:
                        </p>
                        <ul className="space-y-2">
                          {report.violations.map((v, idx) => {
                            const isFocused = selectedRuleId === v.rule.id;
                            return (
                              <li key={v.id}>
                                <button
                                  type="button"
                                  onClick={() => {
                                    playSoftTapFeedback('tap', soundMuted);
                                    setSelectedRuleId(v.rule.id);
                                  }}
                                  className={`w-full min-h-[48px] text-start rounded-2xl border-2 p-3 transition-colors ${
                                    isFocused
                                      ? 'border-[#1C1917] bg-[#FEF3C7]'
                                      : 'border-[#1C1917]/25 bg-[#FFFBEB] hover:border-[#1C1917]'
                                  }`}
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <span className="text-xs sm:text-sm font-black text-[#1C1917]">
                                      {idx + 1}. {v.challanLine}
                                    </span>
                                    <span className="text-xs font-mono font-bold text-[#DC2626] tabular-nums shrink-0">
                                      Rs. {v.rule.finePkr * v.occurrences}
                                    </span>
                                  </div>
                                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                                    <span className="text-xs font-semibold text-[#57534E]">
                                      {v.rule.officerQuip}
                                    </span>
                                    <span
                                      dir="rtl"
                                      lang="pa-Arab"
                                      className="nastaliq-compact text-base text-[#0F766E] shrink-0"
                                    >
                                      {scaffolding === 1
                                        ? v.replacementVoweled
                                        : v.replacementPlain}
                                    </span>
                                  </div>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    {/* Clean Chit Celebration */}
                    {report.verdictTier === 'clean' && (
                      <div className="rounded-2xl border-2 border-[#16A34A] bg-[#DCFCE7] p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#15803D]">
                            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>Clean Chit Verified · +10 Bonus Mohars</span>
                          </div>
                          <Coins className="w-5 h-5 text-[#F59E0B] shrink-0" aria-hidden="true" />
                        </div>
                        <p className="text-xs font-semibold text-[#1C1917]">
                          Authentic Punjabi markers spotted:{' '}
                          <span className="font-black font-mono text-[#15803D] tabular-nums">
                            {report.punjabiMarkerCount}
                          </span>
                        </p>
                        {dholCaption && (
                          <p
                            role="status"
                            aria-live="polite"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1C1917]/20 bg-[#FFFFFF] px-2.5 py-1 text-xs font-extrabold text-[#15803D]"
                          >
                            <Music className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>{dholCaption}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Persona Reaction & Shareable Challan / Roast Card */}
                {personaReaction && (
                  <PersonaRoastCard
                    persona={persona}
                    onChangePersona={onChangePersona}
                    soundMuted={soundMuted}
                    reaction={personaReaction}
                    shareButtonLabel="Share Challan / Roast"
                    sharePayload={{
                      title: `Urdu Police Challan #${report.challanNumber}`,
                      subtitle: `Scenario: ${activePrompt.title}`,
                      score: report.purityScore,
                      scoreLabel: 'Punjabi Purity',
                      dialect,
                      reaction: personaReaction,
                      highlights: report.violations.map((v) => v.challanLine),
                      footerNote:
                        report.violations.length > 0
                          ? `Pure rewrite: "${report.correctedText}"`
                          : 'Zero Urdu fines on GT Road!',
                    }}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* INLINE FORENSIC HIGHLIGHT + PURE REWRITE */}
      {report && report.verdictTier !== 'unrecognized' && (
        <section className="tactile-card rounded-3xl p-5 sm:p-7 bg-[#FFFFFF] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#1C1917]">
                Inline Word-by-Word Inspection
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[#57534E]">
                Red highlights show detected Urdu slips with their authentic{' '}
                {dialect === 'majhi' ? 'Majhi' : 'Pothohari'} replacements; teal underlines mark
                authentic Punjabi words.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {report.violations.length > 0 && (
                <button
                  type="button"
                  onClick={handleApplyAutoFix}
                  className="tactile-tile rounded-xl bg-[#0F766E] text-white hover:bg-[#0D5F58] px-3.5 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Wand2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Convert All to Pure Punjabi</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleCopyPureFix}
                className="tactile-tile rounded-xl bg-[#FEF3C7] hover:bg-[#FDE68A] text-[#1C1917] px-3.5 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                {copiedFix ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                    <span>Copied Pure Version!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
                    <span>Copy Pure Punjabi</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Inline Token Display */}
          <div
            dir={report.isMostlyScript ? 'rtl' : 'ltr'}
            className={`rounded-2xl border-2 border-[#1C1917] bg-[#FFFBEB] p-5 leading-loose overflow-visible ${
              report.isMostlyScript
                ? 'nastaliq-text text-xl sm:text-2xl'
                : 'text-base sm:text-lg font-medium text-[#1C1917]'
            }`}
          >
            {report.tokens.map((tok) => {
              if (tok.kind === 'whitespace' || tok.kind === 'punctuation') {
                return <React.Fragment key={tok.id}>{tok.raw}</React.Fragment>;
              }

              if (tok.kind === 'urdu_violation' && tok.rule) {
                const isSelected = selectedRuleId === tok.rule.id;
                const displayRep = report.isMostlyScript
                  ? scaffolding === 1
                    ? tok.replacementVoweled
                    : tok.replacementPlain
                  : tok.replacementRoman;

                return (
                  <React.Fragment key={tok.id}>
                    {tok.leadingPunct}
                    <button
                      type="button"
                      onClick={() => {
                        playSoftTapFeedback('tap', soundMuted);
                        setSelectedRuleId(tok.rule!.id);
                      }}
                      title={`Urdu word '${tok.coreText}' → Punjabi '${tok.replacementRoman}'`}
                      className={`inline-flex items-baseline gap-1.5 rounded-xl px-2.5 py-1.5 my-0.5 mx-0.5 border-2 transition-transform ${
                        isSelected
                          ? 'bg-[#DC2626] text-white border-[#1C1917] scale-[1.03]'
                          : 'bg-[#FEE2E2] text-[#B91C1C] border-[#DC2626] hover:bg-[#FECACA]'
                      }`}
                    >
                      <span className="line-through decoration-2 font-bold">
                        {tok.coreText}
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-black no-underline ${
                          isSelected ? 'text-[#FEF3C7]' : 'text-[#0F766E]'
                        }`}
                      >
                        → {displayRep}
                      </span>
                    </button>
                    {tok.trailingPunct}
                  </React.Fragment>
                );
              }

              if (tok.kind === 'punjabi_pure') {
                return (
                  <React.Fragment key={tok.id}>
                    {tok.leadingPunct}
                    <span className="underline decoration-[#16A34A] decoration-2 underline-offset-4 font-bold text-[#15803D]">
                      {tok.coreText}
                    </span>
                    {tok.trailingPunct}
                  </React.Fragment>
                );
              }

              return <React.Fragment key={tok.id}>{tok.raw}</React.Fragment>;
            })}
          </div>

          {/* Focused Violation Detail + Full Clean Version */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border-2 border-[#1C1917]/25 bg-[#CCFBF1]/45 p-4 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                Pure {dialect === 'majhi' ? 'Majhi' : 'Pothohari'} Version
              </p>
              {report.isMostlyScript ? (
                <NastaliqText
                  voweled={report.correctedText}
                  plain={report.correctedText}
                  roman={activePrompt.pureSampleMajhi}
                  scaffolding={scaffolding}
                  size="md"
                  hideRoman
                />
              ) : (
                <p className="text-sm sm:text-base font-extrabold text-[#1C1917]">
                  “{report.correctedText}”
                </p>
              )}
            </div>

            {activeSelectedViolation ? (
              <div className="rounded-2xl border-2 border-[#1C1917]/25 bg-[#FEF3C7]/70 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#EA580C]">
                    Officer’s Note · {activeSelectedViolation.rule.category}
                  </span>
                  <span
                    dir="rtl"
                    lang="pa-Arab"
                    className="nastaliq-compact text-lg text-[#1C1917]"
                  >
                    {scaffolding === 1
                      ? activeSelectedViolation.replacementVoweled
                      : activeSelectedViolation.replacementPlain}
                  </span>
                </div>
                <p className="text-sm font-black text-[#1C1917]">
                  Swap{' '}
                  <span className="text-[#DC2626]">
                    “{activeSelectedViolation.matchedText}”
                  </span>{' '}
                  →{' '}
                  <span className="text-[#0F766E]">
                    “{activeSelectedViolation.replacementRoman}”
                  </span>
                </p>
                <p className="text-xs font-medium text-[#57534E]">
                  {activeSelectedViolation.rule.officerQuip}
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border-2 border-[#1C1917]/25 bg-[#DCFCE7] p-4 space-y-1.5">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#15803D]">
                  Inspector Ustad’s Tip
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#1C1917]">
                  Zero Urdu code-switches flagged! Switch dialects in the bar above to compare
                  Majhi and Pothohari forms, or try another scenario.
                </p>
              </div>
            )}
          </div>
        </section>
      )}

      <PhoolPattiDivider />

      {/* SEARCHABLE URDU-TO-PUNJABI RULEBOOK */}
      <section className="tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF]">
        <button
          type="button"
          aria-expanded={showRulebook}
          onClick={() => {
            playSoftTapFeedback('tap', soundMuted);
            setShowRulebook((v) => !v);
          }}
          className="w-full min-h-[56px] px-5 sm:px-6 py-4 bg-[#BE185D] text-white flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 text-start"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base sm:text-lg font-black">
                Urdu Police Rulebook ({URDU_TO_PUNJABI_RULES.length} Common Code-Switches)
              </h2>
              <p className="text-xs font-semibold text-[#FCE7F3]">
                Browse every Urdu filler and its authentic Majhi &amp; Pothohari Punjabi swap
              </p>
            </div>
          </div>
          <span className="tactile-tile rounded-xl bg-[#FFFFFF] text-[#1C1917] px-3 py-1.5 text-xs font-extrabold whitespace-nowrap shrink-0">
            {showRulebook ? 'Hide Rulebook' : 'Browse All Rules'}
          </span>
        </button>

        {showRulebook && (
          <div className="p-5 sm:p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search
                  className="w-4 h-4 text-[#57534E] absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={ruleSearch}
                  onChange={(e) => setRuleSearch(e.target.value)}
                  placeholder="Search Urdu or Punjabi word..."
                  aria-label="Search Urdu Police rulebook"
                  className="w-full min-h-[44px] rounded-xl border-2 border-[#1C1917] bg-[#FFFBEB] pl-9 pr-3 py-2 text-xs sm:text-sm font-semibold text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#BE185D]"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CATEGORY_FILTERS.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setRuleCategory(cat);
                    }}
                    className={`tactile-tile rounded-xl px-2.5 min-h-[44px] text-xs font-extrabold whitespace-nowrap ${
                      ruleCategory === cat
                        ? 'bg-[#1C1917] text-[#FEF3C7]'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredRules.map((rule) => {
                const rep = getDialectReplacement(rule, dialect);
                return (
                  <div
                    key={rule.id}
                    className="rounded-2xl border-2 border-[#1C1917]/25 bg-[#FFFBEB] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#57534E]">
                      <span>{rule.category}</span>
                      <span className="font-mono text-[#DC2626] tabular-nums">
                        Rs. {rule.finePkr}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-sm font-black">
                        <span className="text-[#DC2626] line-through mr-2">
                          {rule.urduWord}
                        </span>
                        <span className="text-[#0F766E]">→ {rep.roman}</span>
                      </div>
                      <span
                        dir="rtl"
                        lang="pa-Arab"
                        className="nastaliq-compact text-lg text-[#1C1917] shrink-0"
                      >
                        {scaffolding === 1 ? rep.voweled : rep.plain}
                      </span>
                    </div>
                    <p className="text-xs text-[#57534E] leading-relaxed">
                      {rule.officerQuip}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
