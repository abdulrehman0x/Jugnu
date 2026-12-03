const SOUND_MUTED_STORAGE_KEY = 'chaah_shahmukhi_sound_muted_v1';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay blocks if triggered without user gesture
    });
  }
  return sharedAudioCtx;
}

export function loadSoundMuted(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SOUND_MUTED_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveSoundMuted(muted: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_MUTED_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Original procedural Web Audio synthesis of a soft Punjabi dhol + warm chimta/tumbi beat.
 * Gentle gain ceiling (<= 0.16) so completion feedback feels warm and never startling.
 */
function triggerDholStrike(
  ctx: AudioContext,
  startTime: number,
  side: 'dagga' | 'tilli',
  volume = 0.15
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();

  if (side === 'dagga') {
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(112, startTime);
    osc.frequency.exponentialRampToValueAtTime(54, startTime + 0.19);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(280, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.26);
  } else {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(245, startTime);
    osc.frequency.exponentialRampToValueAtTime(165, startTime + 0.1);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, startTime);
    filter.Q.setValueAtTime(1.4, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(volume * 0.65, startTime + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.12);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.14);
  }
}

function triggerSoftChime(
  ctx: AudioContext,
  startTime: number,
  freq: number,
  volume = 0.05
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.28);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + 0.3);
}

/** Play a soft, joyful Punjabi dhol chaal cadence on completion (lesson, clean chit, daily check-in). */
export function playSoftDholCompletion(muted: boolean): boolean {
  if (muted) return false;
  const ctx = getAudioContext();
  if (!ctx) return false;

  const now = ctx.currentTime + 0.02;
  triggerDholStrike(ctx, now, 'dagga', 0.15);
  triggerDholStrike(ctx, now + 0.14, 'tilli', 0.11);
  triggerDholStrike(ctx, now + 0.26, 'tilli', 0.1);
  triggerDholStrike(ctx, now + 0.4, 'dagga', 0.16);
  triggerDholStrike(ctx, now + 0.41, 'tilli', 0.09);

  triggerSoftChime(ctx, now + 0.41, 523.25, 0.04);
  triggerSoftChime(ctx, now + 0.52, 659.25, 0.045);
  return true;
}

/** Subtle wooden tap/answer feedback for tactile controls. */
export function playSoftTapFeedback(
  kind: 'tap' | 'correct' | 'wrong',
  muted: boolean
): void {
  if (muted) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + 0.005;
  if (kind === 'tap') {
    triggerDholStrike(ctx, now, 'tilli', 0.045);
  } else if (kind === 'correct') {
    triggerDholStrike(ctx, now, 'tilli', 0.075);
    triggerSoftChime(ctx, now + 0.04, 587.33, 0.045);
    triggerSoftChime(ctx, now + 0.13, 783.99, 0.045);
  } else {
    triggerDholStrike(ctx, now, 'dagga', 0.07);
  }
}
