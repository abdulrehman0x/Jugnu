import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Share2, Download, Check, MessageSquareQuote } from 'lucide-react';
import {
  FeedbackPersona,
  PERSONA_OPTIONS,
  PersonaReaction,
} from '../../lib/personaFeedbackEngine';
import {
  ShareRoastPayload,
  buildFormattedShareText,
  downloadOrShareRoastImage,
} from '../../lib/shareRoastCard';
import { playSoftTapFeedback } from '../../lib/soundEffects';

interface PersonaSelectorBarProps {
  persona: FeedbackPersona;
  onChangePersona: (p: FeedbackPersona) => void;
  soundMuted?: boolean;
  label?: string;
}

export const PersonaSelectorBar: React.FC<PersonaSelectorBarProps> = ({
  persona,
  onChangePersona,
  soundMuted = false,
  label = 'Feedback Critic',
}) => {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <span className="text-xs font-extrabold uppercase tracking-wider text-[#57534E] whitespace-nowrap">
        {label}
      </span>
      <div
        role="group"
        aria-label="Choose Character Feedback Persona"
        className="inline-flex flex-wrap p-1 rounded-xl bg-[#FEF3C7] border-2 border-[#1C1917] gap-1 max-w-full"
      >
        {PERSONA_OPTIONS.map((opt) => {
          const active = opt.id === persona;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={active}
              title={opt.tagline}
              onClick={() => {
                playSoftTapFeedback('tap', soundMuted);
                onChangePersona(opt.id);
              }}
              className={`px-3 min-h-[44px] rounded-lg text-xs font-extrabold whitespace-nowrap transition-colors ${
                active
                  ? `${opt.activeBg} ${opt.activeText}`
                  : 'text-[#1C1917] hover:bg-[#FFFFFF]'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface PersonaRoastCardProps {
  persona: FeedbackPersona;
  onChangePersona: (p: FeedbackPersona) => void;
  soundMuted?: boolean;
  reaction: PersonaReaction;
  sharePayload: ShareRoastPayload;
  shareButtonLabel?: string;
}

export const PersonaRoastCard: React.FC<PersonaRoastCardProps> = ({
  persona,
  onChangePersona,
  soundMuted = false,
  reaction,
  sharePayload,
  shareButtonLabel = 'Share Challan / Roast',
}) => {
  const [copiedText, setCopiedText] = useState(false);
  const [imageStatus, setImageStatus] = useState<'idle' | 'saved'>('idle');

  const handleCopyRoast = async () => {
    playSoftTapFeedback('tap', soundMuted);
    const formatted = buildFormattedShareText(sharePayload);
    try {
      await navigator.clipboard.writeText(formatted);
    } catch {
      // Clipboard fallback ignored gracefully
    }
    setCopiedText(true);
    window.setTimeout(() => setCopiedText(false), 2000);
  };

  const handleDownloadCard = async () => {
    playSoftTapFeedback('tap', soundMuted);
    const outcome = await downloadOrShareRoastImage(sharePayload);
    if (outcome === 'downloaded' || outcome === 'shared') {
      setImageStatus('saved');
      window.setTimeout(() => setImageStatus('idle'), 2200);
    }
  };

  return (
    <div
      className={`tactile-card rounded-2xl overflow-hidden bg-gradient-to-br ${reaction.persona.cardGradient}`}
    >
      <div className="px-4 sm:px-5 py-3 border-b border-[#1C1917]/15 bg-[#FFFFFF]/85">
        <PersonaSelectorBar
          persona={persona}
          onChangePersona={onChangePersona}
          soundMuted={soundMuted}
          label="Persona Critic"
        />
      </div>

      <div className="p-4 sm:p-5 space-y-3.5 text-start">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider">
          <div className="flex items-center gap-1.5" style={{ color: reaction.persona.accentColor }}>
            <MessageSquareQuote className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{reaction.persona.label}</span>
            <span className="text-[#1C1917]/30" aria-hidden="true">·</span>
            <span className="text-[#57534E]">{reaction.persona.shortRole}</span>
          </div>
          <span className="text-[#57534E]">{reaction.verdictStamp}</span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={`${reaction.persona.id}-${reaction.romanPunjabi}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="rounded-xl border-2 border-[#1C1917] bg-[#FFFFFF] p-3.5 sm:p-4 space-y-1.5"
          >
            <p className="text-sm sm:text-base font-extrabold text-[#1C1917] leading-snug">
              “{reaction.romanPunjabi}”
            </p>
            <p className="text-xs sm:text-sm font-medium text-[#57534E] leading-relaxed">
              {reaction.englishTranslation}
            </p>
          </motion.div>
        </AnimatePresence>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-0.5">
          <button
            type="button"
            onClick={handleDownloadCard}
            className="tactile-tile rounded-xl bg-[#FFFFFF] hover:bg-[#FEF3C7] text-[#1C1917] px-3 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {imageStatus === 'saved' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                <span>Saved Summary PNG!</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5 text-[#BE185D]" aria-hidden="true" />
                <span>Save Summary Card</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyRoast}
            className="tactile-tile rounded-xl bg-[#1C1917] hover:bg-[#292524] text-white px-3.5 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {copiedText ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>Copied Roast Text!</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
                <span>{shareButtonLabel}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
