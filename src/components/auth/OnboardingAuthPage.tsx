import React, { useState } from 'react';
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
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  Mail,
  Sparkles,
  UserPlus,
  Compass,
} from 'lucide-react';
import { auth, googleProvider } from '../../lib/firebase';
import { COURSE_LEVELS } from '../../data/curriculum';
import { CourseLevel, Dialect, ScaffoldingStage } from '../../types/learning';
import { UstadMascot } from '../heritage/UstadMascot';
import { KashiArchCrest, PhoolPattiDivider } from '../heritage/TruckArtFrame';
import { NastaliqText } from '../shahmukhi/NastaliqText';

type AuthMode = 'signup' | 'login' | 'reset';

export interface OnboardingPreferences {
  displayName?: string;
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  learningGoal: CourseLevel;
}

interface OnboardingAuthPageProps {
  mode: 'auth' | 'personalize';
  currentUser: User | null;
  initialDialect: Dialect;
  initialScaffolding: ScaffoldingStage;
  initialGoal: CourseLevel;
  canDismiss?: boolean;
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
          'Email/Password sign-in is not enabled yet in your Firebase Console (Authentication -> Sign-in method). You can enable it there or use Continue with Google right above.',
        needsConsoleProviderEnable: true,
      };
    case 'auth/email-already-in-use':
      return {
        message: 'An account with this email already exists. Try logging in instead.',
      };
    case 'auth/invalid-email':
      return { message: 'Please enter a valid email address.' };
    case 'auth/weak-password':
      return { message: 'Password must be at least 6 characters long.' };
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
  initialGoal,
  canDismiss = false,
  onDismiss,
  onCompletePersonalization,
  onContinueAsGuest,
  onEmailAuthCreated,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [displayName, setDisplayName] = useState(currentUser?.displayName ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [dialect, setDialect] = useState<Dialect>(initialDialect);
  const [scaffolding, setScaffolding] = useState<ScaffoldingStage>(initialScaffolding);
  const [learningGoal, setLearningGoal] = useState<CourseLevel>(initialGoal);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showConsoleTip, setShowConsoleTip] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGoogleAuth = async () => {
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
          dialect,
          scaffolding,
          learningGoal,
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
        learningGoal,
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
      <div className="min-h-screen flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-2xl tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB]">
          <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
          <form onSubmit={handlePersonalizeSubmit} className="p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
                  Step 2 of 2 · Personalize Your GT Road
                </p>
                <h1 className="text-2xl sm:text-3xl font-black text-[#1C1917]">
                  Jee aayaan nu, {currentUser.displayName || 'Ustad'}!
                </h1>
                <p className="text-sm text-[#57534E]">
                  Pick your dialect, Shahmukhi script support, and starting level. You can switch anytime.
                </p>
              </div>
              <KashiArchCrest className="hidden sm:block shrink-0" />
            </div>

            <div>
              <label
                htmlFor="onboard-name"
                className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917] mb-1.5"
              >
                Display Name
              </label>
              <input
                id="onboard-name"
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="e.g. Ayesha / Bilal"
                className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] px-4 py-2.5 min-h-[44px] text-sm font-bold text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917]">
                1. Choose Your Punjabi Dialect
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setDialect('majhi')}
                  className={`tactile-tile rounded-2xl p-4 text-start transition-colors min-h-[44px] ${
                    dialect === 'majhi'
                      ? 'bg-[#CCFBF1] text-[#1C1917]'
                      : 'bg-[#FFFFFF] text-[#57534E] hover:bg-[#FEF3C7]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-[#1C1917]">Majhi (Standard)</span>
                    {dialect === 'majhi' && (
                      <CheckCircle2 className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-xs mt-1 text-[#57534E]">
                    Lahore, Gujranwala, Sialkot &amp; Kasur. Uses Tussi, kiven, jaaṇa.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setDialect('pothohari')}
                  className={`tactile-tile rounded-2xl p-4 text-start transition-colors min-h-[44px] ${
                    dialect === 'pothohari'
                      ? 'bg-[#FCE7F3] text-[#1C1917]'
                      : 'bg-[#FFFFFF] text-[#57534E] hover:bg-[#FEF3C7]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-[#1C1917]">Pothohari (Northern)</span>
                    {dialect === 'pothohari' && (
                      <CheckCircle2 className="w-4 h-4 text-[#BE185D]" aria-hidden="true" />
                    )}
                  </div>
                  <p className="text-xs mt-1 text-[#57534E]">
                    Rawalpindi, Islamabad, Jhelum &amp; Chakwal. Uses Tussaan, miki, julna.
                  </p>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917]">
                2. Shahmukhi Script Comfort
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  { stage: 1 as ScaffoldingStage, title: 'Stage 1', desc: 'Vowels + Roman' },
                  { stage: 2 as ScaffoldingStage, title: 'Stage 2', desc: 'Plain + Roman' },
                  { stage: 3 as ScaffoldingStage, title: 'Stage 3', desc: 'Ustad Pure Script' },
                ].map((opt) => (
                  <button
                    key={opt.stage}
                    type="button"
                    onClick={() => setScaffolding(opt.stage)}
                    className={`tactile-tile rounded-2xl p-3 min-h-[44px] text-start ${
                      scaffolding === opt.stage
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#FFFFFF] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <span className="block text-xs font-black">{opt.title}</span>
                    <span className="block text-xs font-bold mt-0.5 opacity-90">
                      {opt.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917]">
                3. Starting Course Tier
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {COURSE_LEVELS.map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setLearningGoal(lvl.id)}
                    className={`tactile-tile rounded-2xl p-3 min-h-[44px] text-start ${
                      learningGoal === lvl.id
                        ? 'bg-[#1C1917] text-[#FFFBEB]'
                        : 'bg-[#FFFFFF] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    <span className="block text-xs font-black">{lvl.shortLabel}</span>
                    <span className="block text-xs font-bold mt-0.5 opacity-85">{lvl.title}</span>
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border-2 border-[#DC2626] bg-[#FEE2E2] px-4 py-3 text-xs font-bold text-[#991B1B]"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full tactile-btn rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white min-h-[48px] py-3.5 px-6 text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <span>{submitting ? 'Saving your profile...' : 'Save & Enter GT Road'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-3 sm:px-6 py-6 sm:py-12">
      {canDismiss && onDismiss && (
        <div className="w-full max-w-5xl mb-4 flex justify-start">
          <button
            type="button"
            onClick={onDismiss}
            className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] min-h-[44px] px-4 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917] inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Back to Unit 1 Preview</span>
          </button>
        </div>
      )}
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
        {/* Left Heritage Welcome Showcase */}
        <section className="lg:col-span-6 tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB] flex flex-col justify-between">
          <div>
            <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
            <div className="p-5 sm:p-8 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
                    Pakistani Punjabi · Shahmukhi Script
                  </p>
                  <h1 className="mt-1 flex flex-wrap items-baseline gap-3 text-[#1C1917]">
                    <span
                      dir="rtl"
                      lang="pa-Arab"
                      className="nastaliq-compact text-4xl sm:text-5xl font-bold text-[#1C1917] leading-[2.05] overflow-visible"
                    >
                      جُگنو
                    </span>
                    <span className="text-xl sm:text-2xl font-black tracking-tight text-[#BE185D]">
                      Jugnu
                    </span>
                  </h1>
                </div>
                <KashiArchCrest className="hidden md:block shrink-0" />
              </div>

              <div className="rounded-2xl bg-[#FFFFFF] border-2 border-[#1C1917] p-4">
                <NastaliqText
                  voweled="جی آیاں نُوں! آؤ پَنجابی سِکّھیے"
                  plain="جی آیاں نوں! آؤ پنجابی سکھیے"
                  roman="Jee aayaan nu! Aao Punjabi sikkhiye"
                  scaffolding={scaffolding}
                  size="lg"
                />
              </div>

              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                From your first cup of kaṛak doodh-patti in Rawalpindi to reading Baba Bulleh Shah
                and unvoweled Lahori prose. Sign up or start as a guest to build your streak, earn
                Mohars, and master Shahmukhi.
              </p>

              <ul className="space-y-2.5 text-sm font-bold text-[#1C1917]">
                <li className="flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>36 lessons to speak and read Pakistani Punjabi across 12 GT Road units</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Compass className="w-4 h-4 text-[#0F766E] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Live Majhi (Lahore) &amp; Pothohari (Pindi) dialect switching</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#BE185D] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Master retroflex letters ݨ &amp; ݪ, idioms, and Truck-Art poetry plaques</span>
                </li>
              </ul>

              {/* First-Run Question: Dialect & Script Comfort */}
              <div className="rounded-2xl border-2 border-[#1C1917] bg-[#FFFFFF] p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                  Quick Setup · Choose Dialect &amp; Script Before Starting
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    aria-pressed={dialect === 'majhi'}
                    onClick={() => setDialect('majhi')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#1C1917] text-xs font-extrabold text-start transition-colors ${
                      dialect === 'majhi'
                        ? 'bg-[#1C1917] text-[#FEF3C7]'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    Majhi (Lahore · Tussi)
                  </button>
                  <button
                    type="button"
                    aria-pressed={dialect === 'pothohari'}
                    onClick={() => setDialect('pothohari')}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#1C1917] text-xs font-extrabold text-start transition-colors ${
                      dialect === 'pothohari'
                        ? 'bg-[#1C1917] text-[#FEF3C7]'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    Pothohari (Pindi · Tussaan)
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { stage: 1 as ScaffoldingStage, label: 'Voweled' },
                    { stage: 2 as ScaffoldingStage, label: 'Plain + Roman' },
                    { stage: 3 as ScaffoldingStage, label: 'Ustad Script' },
                  ].map((opt) => (
                    <button
                      key={opt.stage}
                      type="button"
                      aria-pressed={scaffolding === opt.stage}
                      onClick={() => setScaffolding(opt.stage)}
                      className={`min-h-[44px] px-2 py-2 rounded-xl border-2 border-[#1C1917] text-xs font-extrabold text-center transition-colors ${
                        scaffolding === opt.stage
                          ? 'bg-[#0F766E] text-white'
                          : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="px-6 sm:px-8 pb-6 space-y-4">
            <PhoolPattiDivider />
            <UstadMascot
              mood="toast"
              size="md"
              caption="Aao jee! Account bnao te apṇi chaah da cup tayar rakho!"
            />
          </div>
        </section>

        {/* Right Sign-Up / Log-In Card */}
        <section className="lg:col-span-6 tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF] flex flex-col justify-between">
          <div>
            <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
            <div className="p-6 sm:p-8 space-y-5">
              {/* Segmented Sign Up / Log In / Reset Switcher */}
              <div
                role="tablist"
                aria-label="Account access mode"
                className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-[#FEF3C7] border-2 border-[#1C1917]"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'signup'}
                  onClick={() => {
                    setAuthMode('signup');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`min-h-[44px] py-2 px-2 sm:px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    authMode === 'signup'
                      ? 'bg-[#1C1917] text-[#FEF3C7]'
                      : 'text-[#1C1917] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Sign Up</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'login'}
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`min-h-[44px] py-2 px-2 sm:px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    authMode === 'login'
                      ? 'bg-[#1C1917] text-[#FEF3C7]'
                      : 'text-[#1C1917] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Log In</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={authMode === 'reset'}
                  onClick={() => {
                    setAuthMode('reset');
                    setErrorMsg(null);
                    setInfoMsg(null);
                  }}
                  className={`min-h-[44px] py-2 px-2 sm:px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    authMode === 'reset'
                      ? 'bg-[#1C1917] text-[#FEF3C7]'
                      : 'text-[#1C1917] hover:bg-[#FFFFFF]'
                  }`}
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-black text-[#1C1917]">
                  {authMode === 'signup'
                    ? 'Create Your Learner Account'
                    : authMode === 'login'
                    ? 'Welcome Back, Yaar!'
                    : 'Reset Your Password'}
                </h2>
                <p className="text-xs sm:text-sm text-[#57534E] font-medium">
                  {authMode === 'signup'
                    ? 'Save your Punjabi progress, FSRS flashcards, and truck-art plaques.'
                    : authMode === 'login'
                    ? 'Sign in to resume your GT Road lessons and streak.'
                    : 'Enter your email and we will send you a password reset link.'}
                </p>
              </div>

              {/* Instant Google Sign-In / Sign-Up */}
              {authMode !== 'reset' && (
                <>
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={submitting}
                    className="w-full tactile-btn rounded-2xl bg-[#FFFBEB] hover:bg-[#FEF3C7] text-[#1C1917] min-h-[48px] py-3 px-4 text-sm font-extrabold inline-flex items-center justify-center gap-3 disabled:opacity-60"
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
                      {authMode === 'signup' ? 'Sign up with Google' : 'Sign in with Google'}
                    </span>
                  </button>

                  <div className="flex items-center gap-3 text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
                    <span className="flex-1 h-0.5 bg-[#1C1917]/15" />
                    <span>or with email</span>
                    <span className="flex-1 h-0.5 bg-[#1C1917]/15" />
                  </div>
                </>
              )}

              {/* Email & Password Form */}
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                {authMode === 'signup' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917] mb-1"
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
                      className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] px-3.5 py-2.5 min-h-[44px] text-sm font-bold text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917] mb-1"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-[#57534E] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                      className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] ps-10 pe-3.5 py-2.5 min-h-[44px] text-sm font-bold text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                    />
                  </div>
                </div>

                {authMode !== 'reset' && (
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="auth-password"
                        className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917]"
                      >
                        Password
                      </label>
                      {authMode === 'login' && (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthMode('reset');
                            setErrorMsg(null);
                          }}
                          className="min-h-[44px] px-1 inline-flex items-center text-xs font-extrabold text-[#BE185D] hover:underline"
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
                            ? '8+ chars with letters & numbers'
                            : 'Enter your password'
                        }
                        className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] px-3.5 pe-12 py-2.5 min-h-[44px] text-sm font-bold text-[#1C1917] focus:outline-none focus:ring-2 focus:ring-[#0F766E]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((s) => !s)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute end-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-[#57534E] hover:text-[#1C1917]"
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

                {authMode === 'signup' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div>
                      <label
                        htmlFor="signup-dialect"
                        className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917] mb-1"
                      >
                        Preferred Dialect
                      </label>
                      <select
                        id="signup-dialect"
                        value={dialect}
                        onChange={(e) => setDialect(e.target.value as Dialect)}
                        className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFBEB] px-3 min-h-[44px] text-xs font-extrabold text-[#1C1917]"
                      >
                        <option value="majhi">Majhi (Lahore)</option>
                        <option value="pothohari">Pothohari (Pindi)</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="signup-goal"
                        className="block text-xs font-extrabold uppercase tracking-wider text-[#1C1917] mb-1"
                      >
                        Starting Goal
                      </label>
                      <select
                        id="signup-goal"
                        value={learningGoal}
                        onChange={(e) => setLearningGoal(e.target.value as CourseLevel)}
                        className="w-full rounded-xl border-2 border-[#1C1917] bg-[#FFFBEB] px-3 min-h-[44px] text-xs font-extrabold text-[#1C1917]"
                      >
                        {COURSE_LEVELS.map((lvl) => (
                          <option key={lvl.id} value={lvl.id}>
                            {lvl.shortLabel}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="rounded-xl border-2 border-[#DC2626] bg-[#FEE2E2] px-4 py-3 text-xs font-bold text-[#991B1B] space-y-1.5"
                  >
                    <p>{errorMsg}</p>
                    {showConsoleTip && (
                      <p className="text-xs font-medium text-[#7F1D1D]">
                        Firebase Console path: Build → Authentication → Sign-in method → Enable
                        Email/Password.
                      </p>
                    )}
                  </div>
                )}

                {infoMsg && (
                  <div
                    role="status"
                    className="rounded-xl border-2 border-[#16A34A] bg-[#DCFCE7] px-4 py-3 text-xs font-bold text-[#14532D]"
                  >
                    {infoMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full tactile-btn rounded-2xl bg-[#EA580C] hover:bg-[#C2410C] text-white min-h-[48px] py-3 px-5 text-sm font-extrabold inline-flex items-center justify-center gap-2 disabled:opacity-60"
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
            </div>
          </div>

          <div className="px-5 sm:px-8 py-3 bg-[#FFFBEB] border-t-2 border-[#1C1917] flex flex-col sm:flex-row items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#57534E]">
              Want to try Unit 1 first?
            </span>
            <button
              type="button"
              onClick={() =>
                onContinueAsGuest({
                  dialect,
                  scaffolding,
                  learningGoal,
                })
              }
              className="min-h-[44px] px-3 rounded-xl inline-flex items-center text-xs font-extrabold text-[#0F766E] hover:bg-[#FEF3C7] hover:underline whitespace-nowrap"
            >
              Continue as Guest (Unit 1 Preview) →
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
