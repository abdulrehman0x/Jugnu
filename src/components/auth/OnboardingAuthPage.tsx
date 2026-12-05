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
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  LogIn,
  Mail,
  UserPlus,
  X,
} from 'lucide-react';
import { auth, googleProvider, warmUpPopupAuth } from '../../lib/firebase';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import { playSoftTapFeedback } from '../../lib/soundEffects';
import { UstadMascot } from '../heritage/UstadMascot';
import { KashiArchCrest } from '../heritage/TruckArtFrame';
import { JugnuFirefly } from '../heritage/JugnuBrand';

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
  hasSavedChoice?: boolean;
  canDismiss?: boolean;
  calmMode?: boolean;
  soundMuted?: boolean;
  onToggleCalmMode?: () => void;
  onSelectScaffolding?: (stage: ScaffoldingStage) => void;
  onDismiss?: () => void;
  onCompletePersonalization: (prefs: OnboardingPreferences) => Promise<void> | void;
  onContinueAsGuest: (prefs: OnboardingPreferences) => void;
  onEmailAuthCreated?: (user: User, prefs: OnboardingPreferences) => void;
}

type AuthActionSource = 'google' | 'email' | 'personalize';

function mapFirebaseAuthError(
  err: unknown,
  source: 'google' | 'email'
): {
  message: string;
  consoleTipTarget?: 'google' | 'email';
} {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  if (code) {
    console.warn('Firebase Auth error code:', code);
  }

  switch (code) {
    case 'auth/operation-not-allowed':
    case 'auth/admin-restricted-operation':
      if (source === 'google') {
        return {
          message:
            'Google sign-in is not enabled yet in Firebase Authentication. Enable Google under Sign-in method in Firebase Console.',
          consoleTipTarget: 'google',
        };
      }
      return {
        message:
          'Email/Password sign-in is not enabled yet in your Firebase Console (Authentication -> Sign-in method). You can enable it there or use Google right above.',
        consoleTipTarget: 'email',
      };
    case 'auth/unauthorized-domain':
      return {
        message:
          'This domain is not authorized for Google Sign-In yet. Add this hostname in Firebase Console -> Authentication -> Settings -> Authorized domains, or open the preview URL directly.',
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
    case 'auth/account-exists-with-different-credential':
      return {
        message:
          'An account already exists for that email with a different sign-in method. Sign in with your original method first.',
      };
    case 'auth/popup-closed-by-user':
      return {
        message:
          'Google sign-in popup was closed before completing. Tap Continue with Google to try again.',
      };
    case 'auth/cancelled-popup-request':
      return {
        message:
          'Another sign-in popup request superseded this one. Tap Continue with Google once more.',
      };
    case 'auth/popup-blocked':
      return {
        message:
          'Your browser blocked the Google sign-in popup. Allow popups for this site or open the app in its own browser tab, then try again.',
      };
    case 'auth/web-storage-unsupported':
      return {
        message:
          'Your browser is blocking third-party storage/cookies in this embedded frame. Allow cookies for accounts.google.com or open the app in a new tab to sign in with Google.',
      };
    case 'auth/network-request-failed':
      return {
        message:
          'Network error while reaching Google Sign-In. Check your connection and try again.',
      };
    case 'auth/internal-error':
      return {
        message:
          'Google sign-in hit a browser/session restriction (common when popups or third-party cookies are blocked in an embedded preview). Allow popups or open the app in a new tab and try again.',
      };
    case 'auth/user-disabled':
      return {
        message: 'This account has been disabled. Contact support if this is unexpected.',
      };
    case 'auth/too-many-requests':
      return {
        message: 'Too many attempts right now. Please wait a moment before trying again.',
      };
    default:
      return {
        message:
          source === 'google'
            ? 'Google sign-in could not be completed. Allow popups/cookies for this site or open the app in a new tab and try again.'
            : 'Authentication could not be completed. Please try again.',
      };
  }
}

export const OnboardingAuthPage: React.FC<OnboardingAuthPageProps> = ({
  mode,
  currentUser,
  initialDialect,
  initialScaffolding,
  hasSavedChoice = false,
  canDismiss = false,
  calmMode = false,
  soundMuted = false,
  onDismiss,
  onCompletePersonalization,
  onContinueAsGuest,
  onEmailAuthCreated,
}) => {
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(Boolean(canDismiss));
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [displayName, setDisplayName] = useState(currentUser?.displayName ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [dialect, setDialect] = useState<Dialect>(initialDialect || 'majhi');
  const [scaffolding, setScaffolding] = useState<ScaffoldingStage>(
    hasSavedChoice ? initialScaffolding || 1 : 1
  );

  const [submittingSource, setSubmittingSource] = useState<AuthActionSource | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorSource, setErrorSource] = useState<AuthActionSource | null>(null);
  const [consoleTipTarget, setConsoleTipTarget] = useState<'google' | 'email' | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const submitting = submittingSource !== null;

  const clearFeedback = () => {
    setErrorMsg(null);
    setErrorSource(null);
    setConsoleTipTarget(null);
    setInfoMsg(null);
  };

  useEffect(() => {
    setScaffolding(hasSavedChoice ? initialScaffolding || 1 : 1);
  }, [hasSavedChoice, initialScaffolding]);

  useEffect(() => {
    if (mode === 'personalize' && currentUser?.displayName && !displayName) {
      setDisplayName(currentUser.displayName);
    }
  }, [mode, currentUser?.displayName, displayName]);

  useEffect(() => {
    if (mode === 'auth' && authModalOpen) {
      warmUpPopupAuth();
    }
  }, [mode, authModalOpen]);

  useEffect(() => {
    if (!authModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAuthModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [authModalOpen]);

  const openAuthModal = (targetMode: 'login' | 'signup') => {
    playSoftTapFeedback('tap', soundMuted);
    warmUpPopupAuth();
    setAuthMode(targetMode);
    setShowEmailForm(false);
    clearFeedback();
    setAuthModalOpen(true);
  };

  const handleTryLesson1 = () => {
    playSoftTapFeedback('tap', soundMuted);
    onContinueAsGuest({
      dialect: 'majhi',
      scaffolding: hasSavedChoice ? initialScaffolding || 1 : 1,
      learningGoal: 'A1',
    });
  };

  const handleGoogleAuth = async () => {
    playSoftTapFeedback('tap', soundMuted);
    clearFeedback();
    setSubmittingSource('google');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const mapped = mapFirebaseAuthError(err, 'google');
      setErrorMsg(mapped.message);
      setErrorSource('google');
      setConsoleTipTarget(mapped.consoleTipTarget ?? null);
    } finally {
      setSubmittingSource(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Please enter your email address.');
      setErrorSource('email');
      return;
    }

    setSubmittingSource('email');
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
          setErrorSource('email');
          setSubmittingSource(null);
          return;
        }
        if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
          setErrorMsg('Choose a password of at least 8 characters with both letters and numbers.');
          setErrorSource('email');
          setSubmittingSource(null);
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
          scaffolding,
          learningGoal: 'A1',
        });
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
    } catch (err) {
      const mapped = mapFirebaseAuthError(err, 'email');
      setErrorMsg(mapped.message);
      setErrorSource('email');
      setConsoleTipTarget(mapped.consoleTipTarget ?? null);
    } finally {
      setSubmittingSource(null);
    }
  };

  const handlePersonalizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearFeedback();
    setSubmittingSource('personalize');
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
      setErrorSource('personalize');
    } finally {
      setSubmittingSource(null);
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

            {errorMsg && errorSource === 'personalize' && (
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
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-between px-3 sm:px-6 pt-3 sm:pt-5 pb-4 overflow-x-hidden">
      {/* Top Bar: Optional Back Button + Top-Right "Log in" (outline) and "Sign up" (filled) */}
      <header className="w-full max-w-5xl flex items-center justify-between gap-2 sm:gap-3 z-20">
        <div>
          {canDismiss && onDismiss ? (
            <button
              type="button"
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                onDismiss();
              }}
              className="tactile-tile rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] min-h-[44px] px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917] inline-flex items-center gap-1.5 sm:gap-2 whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Back to Unit 1</span>
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0 ms-auto">
          <button
            type="button"
            onClick={() => openAuthModal('login')}
            className="min-h-[44px] px-3.5 sm:px-4 py-2 rounded-xl border-2 border-[#FEF3C7] bg-[#161024]/75 hover:bg-[#FEF3C7]/15 text-[#FFFBEB] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center whitespace-nowrap transition-colors"
          >
            Log in
          </button>
          <button
            type="button"
            onClick={() => openAuthModal('signup')}
            className="tactile-tile rounded-xl bg-[#FFFBEB] hover:bg-[#FEF3C7] min-h-[44px] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-extrabold text-[#1C1917] inline-flex items-center justify-center whitespace-nowrap"
          >
            Sign up
          </button>
        </div>
      </header>

      {/* Center Open-Sky Hero + Mascot & Glowing Primary CTA + Plain-Text Feature Row */}
      <main className="w-full max-w-4xl flex-1 flex flex-col items-center justify-center py-4 sm:py-6 text-center">
        {/* Jugnu Firefly & Brand Mark Directly on the Sky */}
        <div className="inline-flex items-center gap-2.5 sm:gap-3 overflow-visible">
          <JugnuFirefly
            calmMode={calmMode}
            variant="sky"
            className="w-10 h-10 sm:w-12 sm:h-12"
          />
          <span
            dir="rtl"
            lang="pa-Arab"
            className="nastaliq-compact text-2xl sm:text-3xl font-bold text-[#FFFBEB] leading-[1.85] py-0 overflow-visible [text-shadow:0_0_20px_rgba(253,224,71,0.38),0_2px_10px_rgba(18,11,24,0.9)]"
          >
            جُگنو
          </span>
          <span aria-hidden="true" className="text-[#FEF3C7]/65 font-bold text-lg">
            ·
          </span>
          <span className="text-lg sm:text-2xl font-black tracking-tight text-[#FDE68A] leading-none [text-shadow:0_2px_10px_rgba(18,11,24,0.9)]">
            Jugnu
          </span>
        </div>

        {/* Large Glowing Nastaliq Greeting Directly on the Sky (No Card or Box) */}
        <h1 className="mt-2 sm:mt-3 overflow-visible">
          <span
            dir="rtl"
            lang="pa-Arab"
            style={{
              textShadow:
                '0 0 32px rgba(253, 224, 71, 0.48), 0 0 12px rgba(254, 243, 199, 0.34), 0 2px 14px rgba(18, 11, 24, 0.92)',
            }}
            className="nastaliq-text block text-4xl sm:text-5xl md:text-6xl font-bold text-[#FFFBEB] overflow-visible"
          >
            جی آیاں نوں
          </span>
        </h1>
        <p className="mt-0.5 text-lg sm:text-2xl font-black tracking-tight text-[#FDE68A] [text-shadow:0_2px_12px_rgba(18,11,24,0.92)]">
          Jee aayaan nu
        </p>
        <p className="mt-2 text-base sm:text-xl font-bold text-[#FFFBEB] [text-shadow:0_2px_10px_rgba(18,11,24,0.92)] max-w-lg">
          Speak the Punjabi your elders love to hear.
        </p>

        {/* Ustad Mascot Beside Primary CTA with Slow Subtle Glow Pulse */}
        <div className="w-full max-w-lg mt-6 sm:mt-8 flex items-center justify-center gap-3 sm:gap-5">
          <UstadMascot mood="toast" size="sm" className="sm:hidden shrink-0" />
          <UstadMascot mood="toast" size="md" className="hidden sm:flex shrink-0" />

          <div className="relative flex-1 min-w-0">
            <span
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(253, 224, 71, 0.72) 0%, rgba(245, 158, 11, 0.36) 52%, rgba(245, 158, 11, 0) 78%)',
              }}
              className={`pointer-events-none absolute -inset-y-3.5 -inset-x-2 sm:-inset-3.5 rounded-3xl ${
                calmMode ? 'opacity-40' : 'jugnu-cta-glow'
              }`}
            />
            <button
              type="button"
              onClick={handleTryLesson1}
              className="relative w-full tactile-btn rounded-2xl bg-[#B9380A] hover:bg-[#9A3412] text-white ring-2 ring-[#FDE68A]/90 min-h-[54px] sm:min-h-[60px] px-4 sm:px-7 py-3 text-sm sm:text-lg font-black inline-flex items-center justify-center gap-2 sm:gap-2.5 whitespace-nowrap shadow-[0_5px_0_#1C1917]"
            >
              <span>Try Lesson 1, no signup</span>
              <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Account Log In Prompt Directly Below CTA */}
        <button
          type="button"
          onClick={() => openAuthModal('login')}
          className="mt-2.5 min-h-[44px] px-3 py-1.5 text-sm sm:text-base font-bold text-[#FFFBEB] hover:text-[#FEF3C7] [text-shadow:0_2px_10px_rgba(18,11,24,0.92)] inline-flex items-center justify-center gap-1.5"
        >
          <span>Already have an account?</span>
          <span className="font-black text-[#FDE68A] underline decoration-[#FDE68A] decoration-2 underline-offset-4">
            Log in
          </span>
        </button>
      </main>

      <div aria-hidden="true" className="h-8 sm:h-12" />

      {/* Save Progress Modal / Mobile Bottom Sheet (Google Sign-In, Email Signup & Log In) */}
      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F0A18]/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setAuthModalOpen(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="save-progress-modal-title"
            className="w-full sm:max-w-md tactile-card rounded-t-3xl sm:rounded-3xl overflow-hidden bg-[#FFFFFF] max-h-[92vh] overflow-y-auto"
          >
            <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
            <div className="p-5 sm:p-7 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2
                    id="save-progress-modal-title"
                    className="text-2xl font-black text-[#1C1917]"
                  >
                    Save your progress
                  </h2>
                  <p className="text-sm font-medium text-[#44403C]">
                    Keep your lessons, memory cards, and collectible stickers safe across devices.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playSoftTapFeedback('tap', soundMuted);
                    setAuthModalOpen(false);
                  }}
                  aria-label="Close save progress dialog"
                  className="min-w-[44px] min-h-[44px] -mt-1 -me-1 rounded-xl border-2 border-[#1C1917]/20 hover:bg-[#FEF3C7] text-[#1C1917] inline-flex items-center justify-center shrink-0"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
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
                    clearFeedback();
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
                    clearFeedback();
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
                      {submittingSource === 'google'
                        ? 'Opening Google Sign-In...'
                        : authMode === 'signup'
                          ? 'Continue with Google'
                          : 'Sign in with Google'}
                    </span>
                  </button>

                  {errorMsg && errorSource === 'google' && (
                    <div
                      role="alert"
                      className="rounded-xl border-2 border-[#DC2626] bg-[#FEE2E2] px-4 py-3 text-sm font-bold text-[#991B1B] space-y-1.5"
                    >
                      <p>{errorMsg}</p>
                      {consoleTipTarget === 'google' && (
                        <p className="text-sm font-medium text-[#7F1D1D]">
                          Firebase Console path: Build → Authentication → Sign-in method → Enable
                          Google.
                        </p>
                      )}
                    </div>
                  )}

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
                      clearFeedback();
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
                          clearFeedback();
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
                          clearFeedback();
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
                              clearFeedback();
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

                  {errorMsg && errorSource === 'email' && (
                    <div
                      role="alert"
                      className="rounded-xl border-2 border-[#DC2626] bg-[#FEE2E2] px-4 py-3 text-sm font-bold text-[#991B1B] space-y-1.5"
                    >
                      <p>{errorMsg}</p>
                      {consoleTipTarget === 'email' && (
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
                      {submittingSource === 'email'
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
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
