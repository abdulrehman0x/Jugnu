import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  LogIn,
  Mail,
  Moon,
  Sparkles,
  Sun,
  UserPlus,
  Volume2,
} from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import {
  getWordOfTheDay,
  playPunjabiAccentAudio,
  stopPunjabiAccentAudio,
} from '../../lib/aajDaLafzService';
import { playSoftTapFeedback } from '../../lib/soundEffects';
import { UstadMascot } from '../heritage/UstadMascot';
import { KashiArchCrest } from '../heritage/TruckArtFrame';
import { JugnuWordmark } from '../heritage/JugnuBrand';

type AuthMode = 'signup' | 'login' | 'reset';

export interface OnboardingPreferences {
  displayName?: string;
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  learningGoal: 'A1' | 'A2' | 'B1' | 'C1';
}

export const SCRIPT_COMFORT_OPTIONS: Array<{
  stage: ScaffoldingStage;
  label: string;
  description: string;
}> = [
  {
    stage: 1,
    label: 'Easy',
    description: 'Full vowel marks and Roman letters help you read every word.',
  },
  {
    stage: 2,
    label: 'Medium',
    description: 'Natural everyday script with Roman reading support.',
  },
  {
    stage: 3,
    label: 'Expert',
    description: 'Pure unvoweled Shahmukhi script with Roman hints hidden.',
  },
];

interface OnboardingAuthPageProps {
  mode: 'auth' | 'personalize';
  currentUser: User | null;
  initialDialect: Dialect;
  initialScaffolding: ScaffoldingStage;
  canDismiss?: boolean;
  calmMode?: boolean;
  soundMuted?: boolean;
  onToggleCalmMode?: () => void;
  onDismiss?: () => void;
  onCompletePersonalization: (prefs: OnboardingPreferences) => Promise<void> | void;
  onContinueAsGuest: (prefs: OnboardingPreferences) => void;
  onEmailAuthCreated?: (user: User, prefs: OnboardingPreferences) => void;
}

function mapFirebaseAuthError(err: unknown): {
  message: string;
  needsConsoleProviderEnable?: boolean;
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      return {
        message:
          'Email/Password sign-in is not enabled yet in your Firebase Console (Authentication -> Sign-in method). You can enable it there or use Google right above.',
        needsConsoleProviderEnable: true,
      };
    case 'auth/email-already-in-use':
      return {
        message: 'An account with this email already exists. Try logging in instead.',
      };
    case 'auth/invalid-email':
      return { message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return { message: 'Password must be at least 8 characters with letters and numbers.' };
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return { message: 'Incorrect email or password. Please check and try again.' };
    case 'auth/popup-closed-by-user':
      return { message: 'Google sign-in popup was closed before completing.' };
    case 'auth/popup-blocked':
      return {
        message:
          'Browser blocked the sign-in popup. Please allow popups for this site and try again.',
      };
    case 'auth/too-many-requests':
      return {
        message: 'Too many attempts right now. Please wait a moment before trying again.',
      };
    default:
      return {
        message: 'Authentication could not be completed. Please try again.',
      };
  }
}

export const OnboardingAuthPage: React.FC<OnboardingAuthPageProps> = ({
  mode,
  currentUser,
  initialDialect,
  initialScaffolding,
  canDismiss = false,
  calmMode = false,
  soundMuted = false,
  onToggleCalmMode,
  onDismiss,
  onCompletePersonalization,
  onContinueAsGuest,
  onEmailAuthCreated,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [displayName, setDisplayName] = useState(currentUser?.displayName ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [dialect, setDialect] = useState<Dialect>(initialDialect || 'majhi');
  const [scaffolding, setScaffolding] = useState<ScaffoldingStage>(initialScaffolding || 1);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConsoleTip, setShowConsoleTip] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const [wordAudioPhase, setWordAudioPhase] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [wordAudioHint, setWordAudioHint] = useState<string | null>(null);

  const { entry: sampleWord } = getWordOfTheDay(new Date());

  useEffect(() => {
    return () => {
      stopPunjabiAccentAudio();
    };
  }, []);

  const handlePlaySampleWord = () => {
    playSoftTapFeedback('tap', soundMuted);
    setWordAudioHint(null);
    void playPunjabiAccentAudio(sampleWord, {
      mode: 'word',
      dialect: 'majhi',
      onLoading: () => setWordAudioPhase('loading'),
      onStart: () => setWordAudioPhase('playing'),
      onEnd: () => setWordAudioPhase('idle'),
      onError: (msg) => {
        setWordAudioPhase('idle');
        setWordAudioHint(msg);
      },
    });
  };

  const handleTryLesson1 = () => {
    playSoftTapFeedback('tap', soundMuted);
    stopPunjabiAccentAudio();
    onContinueAsGuest({
      dialect: 'majhi',
      scaffolding: 1,
      learningGoal: 'A1',
    });
  };

  const handleGoogleAuth = async () => {
    playSoftTapFeedback('tap', soundMuted);
    setErrorMsg(null);
    setInfoMsg(null);
    setShowConsoleTip(false);
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setShowConsoleTip(Boolean(mapped.needsConsoleProviderEnable));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setShowConsoleTip(false);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === 'reset') {
        await sendPasswordResetEmail(auth, trimmedEmail);
        setInfoMsg(
          'If an account exists for that email, a password reset link has been sent. Check your inbox and return to log in.'
        );
        return;
      }

      if (authMode === 'signup') {
        const trimmedName = displayName.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, 80);
        if (!trimmedName) {
          setErrorMsg('Please enter your name so Ustad knows how to greet you.');
          setSubmitting(false);
          return;
        }
        if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
          setErrorMsg('Choose a password of at least 8 characters with both letters and numbers.');
          setSubmitting(false);
          return;
        }
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: trimmedName });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Non-fatal if verification email rate-limited
        }
        onEmailAuthCreated?.(cred.user, {
          displayName: trimmedName,
          dialect: 'majhi',
          scaffolding: 1,
          learningGoal: 'A1',
        });
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err);
      setErrorMsg(mapped.message);
      setShowConsoleTip(Boolean(mapped.needsConsoleProviderEnable));
    } finally {
      setSubmitting(false);
    }
  };

  const handlePersonalizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await onCompletePersonalization({
        displayName: displayName.trim().slice(0, 80) || currentUser?.displayName || undefined,
        dialect,
        scaffolding,
        learningGoal: 'A1',
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Could not save your preferences.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Personalization Step after Google Sign-In for brand-new users
  if (mode === 'personalize' && currentUser) {
    return (
      <div className="relative z-10 min-h-screen flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB]">
          <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
          <form onSubmit={handlePersonalizeSubmit} className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-sm font-extrabold text-[#9D174D]">
                  One quick check before Unit 1
                </p>
                <h1 className="text-2xl sm:text-3xl font-black text-[#1C1917]">
                  Jee aayaan nu, {currentUser.displayName || 'Dost'}!
                </h1>
                <p className="text-sm font-medium text-[#44403C]">
                  You start in Majhi and Easy mode by default. Adjust here or anytime in Settings after Lesson 1.
                </p>
              </div>
              <KashiArchCrest className="hidden sm:block shrink-0" />
            </div>

            <div>
              <label
                htmlFor="onboard-name"
                className="block text-sm font-extrabold text-[#1C1917] mb-1.5"
              >
                Your Name
              </label>
              <input
                id="onboard-name"
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Ayesha or Bilal"
                className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] px-4 py-3 min-h-[48px] text-base font-bold text-[#1C1917] placeholder:text-[#57534E] placeholder:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-extrabold text-[#1C1917]">
                Choose your Punjabi dialect
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  aria-pressed={dialect === 'majhi'}
                  onClick={() => setDialect('majhi')}
                  className={`tactile-tile rounded-2xl p-4 text-start transition-colors min-h-[48px] ${
                    dialect === 'majhi'
                      ? 'bg-[#CCFBF1] text-[#1C1917]'
                      : 'bg-[#FFFFFF] text-[#44403C] hover:bg-[#FEF3C7]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-[#1C1917]">Majhi (Default)</span>
                    {dialect === 'majhi' && (
                      <CheckCircle2 className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-sm font-medium mt-1 text-[#44403C]">
                    Lahore, Gujranwala, Sialkot &amp; Kasur. Uses Tussi, kiven, jaaṇa.
                  </p>
                </button>

                <button
                  type="button"
                  aria-pressed={dialect === 'pothohari'}
                  onClick={() => setDialect('pothohari')}
                  className={`tactile-tile rounded-2xl p-4 text-start transition-colors min-h-[48px] ${
                    dialect === 'pothohari'
                      ? 'bg-[#FCE7F3] text-[#1C1917]'
                      : 'bg-[#FFFFFF] text-[#44403C] hover:bg-[#FEF3C7]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-[#1C1917]">Pothohari (Northern)</span>
                    {dialect === 'pothohari' && (
                      <CheckCircle2 className="w-4 h-4 text-[#9D174D]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-sm font-medium mt-1 text-[#44403C]">
                    Rawalpindi, Islamabad, Jhelum &amp; Chakwal. Uses Tussaan, miki, julna.
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <span className="block text-sm font-extrabold text-[#1C1917]">
                Script reading comfort
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {SCRIPT_COMFORT_OPTIONS.map((opt) => (
                  <button
                    key={opt.stage}
                    type="button"
                    aria-pressed={scaffolding === opt.stage}
                    onClick={() => setScaffolding(opt.stage)}
                    className={`tactile-tile rounded-2xl p-3.5 min-h-[48px] text-start ${
                      scaffolding === opt.stage
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#FFFFFF] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <span className="block text-sm font-black">{opt.label}</span>
                    <span
                      className={`block text-xs sm:text-sm font-medium mt-1 ${
                        scaffolding === opt.stage ? 'text-white/95' : 'text-[#44403C]'
                      }`}
                    >
                      {opt.description}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border-2 border-[#DC2626] bg-[#FEE2E2] px-4 py-3 text-sm font-bold text-[#991B1B]"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full tactile-btn rounded-2xl bg-[#C2410C] hover:bg-[#9A3412] text-white min-h-[50px] py-3.5 px-6 text-base font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{submitting ? 'Saving your profile...' : 'Save & Start Lesson 1'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-3 sm:px-6 py-5 sm:py-10">
      {/* Top Action Strip: Back link (when reopened) + Calm mode toggle */}
      <div className="w-full max-w-5xl mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          {canDismiss && onDismiss && (
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                onDismiss();
              }}
              className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] min-h-[44px] px-4 py-2 text-sm font-extrabold text-[#1C1917] inline-flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Back to Unit 1 Preview</span>
            </button>
          )}
        </div>

        {onToggleCalmMode && (
          <button
            type="button"
            aria-pressed={calmMode}
            onClick={() => {
              playSoftTapFeedback('tap', soundMuted);
              onToggleCalmMode();
            }}
            className="tactile-tile rounded-xl bg-[#FFFBEB] hover:bg-[#FFFFFF] min-h-[44px] px-3.5 py-2 text-sm font-extrabold text-[#1C1917] inline-flex items-center gap-2"
          >
            {calmMode ? (
              <Moon className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
            ) : (
              <Sun className="w-4 h-4 text-[#B45309] shrink-0" aria-hidden="true" />
            )}
            <span>{calmMode ? 'Calm mode: On' : 'Calm mode'}</span>
          </button>
        )}
      </div>

      <main className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-7 items-stretch">
        {/* Card 1: Warm Landing Welcome + Playable Word Card + Main CTA beside Mascot */}
        <section
          aria-label="Try Jugnu Punjabi"
          className="lg:col-span-6 tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB] flex flex-col justify-between h-full"
        >
          <div>
            <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
            <div className="p-5 sm:p-7 space-y-5">
              {/* Brand Lockup with Animated Firefly + Aligned Nastaliq */}
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-extrabold text-[#9D174D]">
                    Pakistani Punjabi · Shahmukhi &amp; Audio
                  </p>
                  <h1 className="overflow-visible">
                    <JugnuWordmark calmMode={calmMode} size="lg" />
                  </h1>
                </div>
                <KashiArchCrest className="hidden md:block shrink-0" />
              </div>

              {/* One Emotional Intro Line */}
              <p className="text-base font-bold text-[#1C1917] leading-snug">
                Speak the Punjabi your elders smile to hear—over warm dhabas and chai.
              </p>

              {/* Playable Word Card with Real Audio */}
              <div
                aria-label={`Playable Punjabi word card: ${sampleWord.roman}`}
                className="rounded-2xl border-2 border-[#1C1917] bg-[#FFFFFF] p-4 sm:p-5 space-y-3"
              >
                <div className="flex items-center justify-between gap-3 overflow-visible">
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                      Hear a real Punjabi word
                    </p>
                    <p className="text-xl font-black text-[#1C1917]">
                      {sampleWord.roman}{' '}
                      <span className="text-sm font-bold font-mono text-[#44403C]">
                        /{sampleWord.phonetic}/
                      </span>
                    </p>
                    <p className="text-sm font-semibold text-[#44403C]">
                      {sampleWord.english}
                    </p>
                  </div>

                  <p
                    dir="rtl"
                    lang="pa-Arab"
                    className="nastaliq-compact text-3xl sm:text-4xl text-[#1C1917] font-normal shrink-0 px-1"
                  >
                    {sampleWord.shahmukhiVoweled}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={handlePlaySampleWord}
                    disabled={wordAudioPhase === 'loading'}
                    className={`tactile-tile rounded-xl min-h-[44px] px-4 py-2 text-sm font-extrabold inline-flex items-center gap-2 whitespace-nowrap ${
                      wordAudioPhase !== 'idle'
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#CCFBF1] hover:bg-[#99F6E4] text-[#1C1917]'
                    }`}
                  >
                    {wordAudioPhase === 'loading' ? (
                      <Loader2 className="w-4 h-4 shrink-0 animate-spin" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {wordAudioPhase === 'loading'
                        ? 'Loading audio...'
                        : wordAudioPhase === 'playing'
                          ? 'Playing audio...'
                          : 'Play audio'}
                    </span>
                  </button>

                  <span className="text-sm font-bold text-[#44403C]">
                    Majhi · Easy mode
                  </span>
                </div>

                {wordAudioHint && (
                  <p role="status" className="text-sm font-bold text-[#9A3412]">
                    {wordAudioHint}
                  </p>
                )}
              </div>

              {/* Short Plain-Language Feature List */}
              <ul className="space-y-2.5 text-sm sm:text-base font-bold text-[#1C1917]">
                <li className="flex items-start gap-2.5">
                  <BookOpen className="w-4 h-4 text-[#C2410C] shrink-0 mt-1" aria-hidden="true" />
                  <span>36 short lessons for everyday Pakistani Punjabi</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Layers className="w-4 h-4 text-[#0F766E] shrink-0 mt-1" aria-hidden="true" />
                  <span>Smart memory cards so new phrases stick naturally</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Award className="w-4 h-4 text-[#9D174D] shrink-0 mt-1" aria-hidden="true" />
                  <span>Collectible stickers as you learn to read the script</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Mascot beside Main CTA Button */}
          <div className="px-5 sm:px-7 pb-6 pt-3 border-t-2 border-[#1C1917]/15 bg-[#FEF3C7]/45">
            <div className="flex items-center gap-3 sm:gap-4">
              <UstadMascot mood="toast" size="sm" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <button
                  type="button"
                  onClick={handleTryLesson1}
                  className="w-full tactile-btn rounded-2xl bg-[#C2410C] hover:bg-[#9A3412] text-white min-h-[52px] px-4 py-3 text-sm sm:text-base font-extrabold inline-flex items-center justify-center gap-2"
                >
                  <span>Try Lesson 1, no signup</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
                <p className="text-xs sm:text-sm font-bold text-[#44403C]">
                  Opens Unit 1 preview in Majhi &amp; Easy mode.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Card 2: Save Your Progress (Google First + Expanding Email Form) */}
        <section
          aria-label="Save your progress"
          className="lg:col-span-6 tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF] flex flex-col justify-between h-full"
        >
          <div>
            <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
            <div className="p-5 sm:p-7 space-y-5">
              <div className="space-y-1.5">
                <h2 className="text-2xl sm:text-3xl font-black text-[#1C1917]">
                  Save your progress
                </h2>
                <p className="text-sm sm:text-base font-medium text-[#44403C]">
                  Keep your lessons, memory cards, and collectible stickers safe across devices.
                </p>
              </div>

              {/* Clean 2-Tab Switcher: Sign Up / Log In */}
              <div
                role="tablist"
                aria-label="Account access mode"
                className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#FEF3C7] border-2 border-[#1C1917]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signup'}
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    setAuthMode('signup');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`min-h-[44px] py-2 px-3 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    authMode === 'signup'
                      ? 'bg-[#1C1917] text-[#FEF3C7]'
                      : 'text-[#1C1917] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <UserPlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sign Up</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login' || authMode === 'reset'}
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    setAuthMode('login');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`min-h-[44px] py-2 px-3 rounded-xl text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    authMode === 'login' || authMode === 'reset'
                      ? 'bg-[#1C1917] text-[#FEF3C7]'
                      : 'text-[#1C1917] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Log In</span>
                </button>
              </div>

              {/* Google Sign-In / Sign-Up First */}
              {authMode !== 'reset' && (
                <div className="space-y-3.5">
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={submitting}
                    className="w-full tactile-btn rounded-2xl bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#1C1917] min-h-[50px] py-3 px-4 text-base font-extrabold inline-flex items-center justify-center gap-3 disabled:opacity-60"
                  >
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z"
                      />
                      <path
                        fill="#34A853"
                        d="M3.6 7.5l3.2 2.4C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 8.2 2.5 4.9 4.6 3.6 7.5z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5C4.5 19.2 7.9 21.5 12 21.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.1 3.2l3 2.4c1.8-1.6 2.7-4.1 2.7-7.9z"
                      />
                    </svg>
                    <span>
                      {authMode === 'signup' ? 'Continue with Google' : 'Sign in with Google'}
                    </span>
                  </button>

                  <div className="flex items-center gap-3 text-sm font-bold text-[#44403C]">
                    <span className="flex-1 h-px bg-[#1C1917]/20" />
                    <span>or</span>
                    <span className="flex-1 h-px bg-[#1C1917]/20" />
                  </div>

                  {/* Email Option that Expands the Form */}
                  <button
                    type="button"
                    aria-expanded={showEmailForm}
                    aria-controls="jugnu-email-auth-form"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setShowEmailForm((open) => !open);
                      setErrorMsg(null);
                      setInfoMsg(null);
                    }}
                    className="w-full tactile-tile rounded-2xl bg-[#FFFFFF] hover:bg-[#FFFBEB] text-[#1C1917] min-h-[48px] py-3 px-4 text-sm sm:text-base font-extrabold inline-flex items-center justify-between gap-2"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Mail className="w-4 h-4 text-[#0F766E] shrink-0" aria-hidden="true" />
                      <span>
                        {authMode === 'signup' ? 'Sign up with email' : 'Log in with email'}
                      </span>
                    </span>
                    {showEmailForm ? (
                      <ChevronUp className="w-4 h-4 text-[#44403C] shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#44403C] shrink-0" aria-hidden="true" />
                    )}
                  </button>

                  {authMode === 'login' && !showEmailForm && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTapFeedback('tap', soundMuted);
                          setAuthMode('reset');
                          setShowEmailForm(true);
                          setErrorMsg(null);
                          setInfoMsg(null);
                        }}
                        className="min-h-[44px] px-2 inline-flex items-center text-sm font-extrabold text-[#9D174D] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Expanded Email / Password / Reset Form */}
              {(showEmailForm || authMode === 'reset') && (
                <form
                  id="jugnu-email-auth-form"
                  onSubmit={handleEmailSubmit}
                  className="space-y-4 pt-1"
                >
                  {authMode === 'reset' && (
                    <div className="flex items-center justify-between gap-2 pb-1">
                      <h3 className="text-base font-black text-[#1C1917]">
                        Reset your password
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          playSoftTapFeedback('tap', soundMuted);
                          setAuthMode('login');
                          setErrorMsg(null);
                          setInfoMsg(null);
                        }}
                        className="min-h-[44px] px-2 inline-flex items-center text-sm font-extrabold text-[#0F766E] hover:underline"
                      >
                        ← Back to Log In
                      </button>
                    </div>
                  )}

                  {authMode === 'signup' && (
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block text-sm font-extrabold text-[#1C1917] mb-1.5"
                      >
                        Your Name
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        maxLength={80}
                        required
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="e.g. Hamza Tariq"
                        className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] px-4 py-3 min-h-[48px] text-base font-bold text-[#1C1917] placeholder:text-[#57534E] placeholder:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="auth-email"
                      className="block text-sm font-extrabold text-[#1C1917] mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail
                        className="w-4 h-4 text-[#44403C] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      />
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={254}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] ps-10 pe-4 py-3 min-h-[48px] text-base font-bold text-[#1C1917] placeholder:text-[#57534E] placeholder:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                    </div>
                  </div>

                  {authMode !== 'reset' && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-sm font-extrabold text-[#1C1917]"
                        >
                          Password
                        </label>
                        {authMode === 'login' && (
                          <button
                            type="button"
                            onClick={() => {
                              playSoftTapFeedback('tap', soundMuted);
                              setAuthMode('reset');
                              setErrorMsg(null);
                              setInfoMsg(null);
                            }}
                            className="min-h-[44px] px-1 inline-flex items-center text-sm font-extrabold text-[#9D174D] hover:underline"
                          >
                            Forgot password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete={authMode === 'signup' ? 'new-password' : 'current-password'}
                          required
                          minLength={authMode === 'signup' ? 8 : 6}
                          maxLength={128}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            authMode === 'signup'
                              ? '8+ characters with letters & numbers'
                              : 'Enter your password'
                          }
                          className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] px-4 pe-12 py-3 min-h-[48px] text-base font-bold text-[#1C1917] placeholder:text-[#57534E] placeholder:opacity-100 focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((s) => !s)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute end-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#44403C] hover:text-[#1C1917]"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Eye className="w-4 h-4" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-xl border-2 border-[#DC2626] bg-[#FEE2E2] px-4 py-3 text-sm font-bold text-[#991B1B] space-y-1.5"
                    >
                      <p>{errorMsg}</p>
                      {showConsoleTip && (
                        <p className="text-sm font-medium text-[#7F1D1D]">
                          Firebase Console path: Build → Authentication → Sign-in method → Enable
                          Email/Password.
                        </p>
                      )}
                    </div>
                  )}

                  {infoMsg && (
                    <div
                      role="status"
                      className="rounded-xl border-2 border-[#16A34A] bg-[#DCFCE7] px-4 py-3 text-sm font-bold text-[#14532D]"
                    >
                      {infoMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full tactile-btn rounded-2xl bg-[#0F766E] hover:bg-[#0D9488] text-white min-h-[50px] py-3 px-5 text-base font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <span>
                      {submitting
                        ? 'Please wait...'
                        : authMode === 'signup'
                          ? 'Create Account & Start'
                          : authMode === 'login'
                            ? 'Log In to My Course'
                            : 'Send Password Reset Email'}
                    </span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>
              )}

              {/* Surface Google/general auth errors cleanly even while email form is collapsed */}
              {!showEmailForm && authMode !== 'reset' && errorMsg && (
                <div
                  role="alert"
                  className="rounded-xl border-2 border-[#DC2626] bg-[#FEE2E2] px-4 py-3 text-sm font-bold text-[#991B1B] space-y-1.5"
                >
                  <p>{errorMsg}</p>
                  {showConsoleTip && (
                    <p className="text-sm font-medium text-[#7F1D1D]">
                      Firebase Console path: Build → Authentication → Sign-in method → Enable
                      Email/Password.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Grounded Footer Area to Keep Card Heights Balanced & Explain Defaults */}
          <div className="px-5 sm:px-7 py-5 bg-[#FFFBEB] border-t-2 border-[#1C1917]/15 space-y-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-sm font-semibold text-[#44403C] leading-relaxed">
                Starts in <strong className="text-[#1C1917]">Majhi</strong> &amp;{' '}
                <strong className="text-[#1C1917]">Easy</strong>. Switch dialect or script level anytime in Settings after Lesson 1:
              </p>
            </div>
            <div className="space-y-1.5 pt-0.5">
              {SCRIPT_COMFORT_OPTIONS.map((opt) => (
                <div
                  key={opt.stage}
                  className={`rounded-xl border px-3 py-2 flex items-baseline gap-2.5 ${
                    opt.stage === 1
                      ? 'border-[#0F766E] bg-[#CCFBF1]/60'
                      : 'border-[#1C1917]/20 bg-[#FFFFFF]'
                  }`}
                >
                  <span className="text-sm font-black text-[#1C1917] shrink-0 min-w-[60px]">
                    {opt.label}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-[#44403C] leading-snug">
                    {opt.description}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
