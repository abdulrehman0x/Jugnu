import { Dialect } from '../types/learning';
import { UstadMood } from '../components/heritage/UstadMascot';

export type FeedbackPersona = 'dramatic_phupho' | 'strict_taya' | 'chill_yaar';

export interface PersonaOption {
  id: FeedbackPersona;
  label: string;
  shortRole: string;
  tagline: string;
  activeBg: string;
  activeText: string;
  cardGradient: string;
  accentColor: string;
}

export const PERSONA_OPTIONS: PersonaOption[] = [
  {
    id: 'dramatic_phupho',
    label: 'Dramatic Phupho',
    shortRole: 'Theatrical Auntie',
    tagline: 'Sighs, cousin comparisons & grudging pride',
    activeBg: 'bg-[#DB2777]',
    activeText: 'text-white',
    cardGradient: 'from-[#FCE7F3] via-[#FFFBEB] to-[#FEF3C7]',
    accentColor: '#BE185D',
  },
  {
    id: 'strict_taya',
    label: 'Strict Taya',
    shortRole: 'Old-School Elder',
    tagline: 'Lahore/Pindi discipline & tusi respect',
    activeBg: 'bg-[#EA580C]',
    activeText: 'text-white',
    cardGradient: 'from-[#FFEDD5] via-[#FFFBEB] to-[#FEF3C7]',
    accentColor: '#C2410C',
  },
  {
    id: 'chill_yaar',
    label: 'Chill Yaar',
    shortRole: 'Campus Bestie',
    tagline: 'Hyped slang & friendly news-anchor roasts',
    activeBg: 'bg-[#0D9488]',
    activeText: 'text-white',
    cardGradient: 'from-[#CCFBF1] via-[#FFFBEB] to-[#FEF3C7]',
    accentColor: '#0F766E',
  },
];

export interface PersonaFeedbackInput {
  persona: FeedbackPersona;
  score: number;
  dialect: Dialect;
  detectedUrduWords?: string[];
  suggestedSwaps?: Array<{ urdu: string; punjabi: string }>;
  context: 'urdu_police' | 'lesson_result';
  lessonTitle?: string;
}

export interface PersonaReaction {
  persona: PersonaOption;
  romanPunjabi: string;
  englishTranslation: string;
  mascotMood: UstadMood;
  verdictStamp: string;
}

export function getPersonaOption(id: FeedbackPersona): PersonaOption {
  return PERSONA_OPTIONS.find((p) => p.id === id) ?? PERSONA_OPTIONS[0];
}

function formatCaughtList(words: string[]): string {
  const unique = Array.from(new Set(words.map((w) => w.toLowerCase())));
  if (unique.length === 0) return '';
  if (unique.length === 1) return `'${unique[0]}'`;
  if (unique.length === 2) return `'${unique[0]}' te '${unique[1]}'`;
  return `'${unique[0]}', '${unique[1]}' te '${unique[2]}'`;
}

function formatSwapHint(
  swaps: Array<{ urdu: string; punjabi: string }> | undefined
): string {
  if (!swaps || swaps.length === 0) return '';
  const first = swaps[0];
  return `'${first.urdu}' di thaan '${first.punjabi}'`;
}

export function generatePersonaFeedback(
  input: PersonaFeedbackInput
): PersonaReaction {
  const personaMeta = getPersonaOption(input.persona);
  const score = Math.max(0, Math.min(100, Math.round(input.score)));
  const urduWords = input.detectedUrduWords ?? [];
  const swaps = input.suggestedSwaps ?? [];
  const caughtRoman = formatCaughtList(urduWords);
  const firstSwap = formatSwapHint(swaps);
  const respectYou = input.dialect === 'majhi' ? 'tusi' : 'tusaan';
  const isCop = input.dialect === 'majhi' ? 'ae' : 'e';
  const pastVerb = input.dialect === 'majhi' ? 'si' : 'sa';

  // TIER 1: 95 - 100% (Mastery / Clean Chit)
  if (score >= 95) {
    if (input.persona === 'dramatic_phupho') {
      return {
        persona: personaMeta,
        romanPunjabi:
          input.context === 'urdu_police'
            ? `Haaye Allah, ${score}%! Chalo shukar ${isCop}, aaj mere Bilal puttar naalon vi changi Punjabi bol layi ${respectYou}!`
            : `Haaye sadqay, ${score}%! Chalo aaj Phupho di izzat bach gayi—chaah le ke aao is khushi vich!`,
        englishTranslation:
          input.context === 'urdu_police'
            ? `Oh my word, ${score}%! Thank goodness—today you actually spoke cleaner Punjabi than my nephew Bilal!`
            : `Bless you, ${score}%! You finally saved Phupho’s family honor today—bring out the chai to celebrate!`,
        mascotMood: 'toast',
        verdictStamp: 'Grudging Phupho Pride',
      };
    }

    if (input.persona === 'strict_taya') {
      return {
        persona: personaMeta,
        romanPunjabi:
          input.context === 'urdu_police'
            ? `Shabash, ${score}%! ${respectYou[0].toUpperCase() + respectYou.slice(1)} asli punjabi di laaj rakh layi—na ik Urdu lafz, na koi nakhra.`
            : `Wah jee wah, ${score}%! Bilkul GT Road de pakke ustaad waang kamm mukaya ${isCop}.`,
        englishTranslation:
          input.context === 'urdu_police'
            ? `Well done, ${score}%! You upheld the dignity of pure Punjabi—not a single Urdu slip, no nonsense.`
            : `Bravo, ${score}%! You finished that like a seasoned GT Road master.`,
        mascotMood: 'toast',
        verdictStamp: 'Taya Approved',
      };
    }

    return {
      persona: personaMeta,
      romanPunjabi: `Oye scene on ${isCop} bro, ${score}%! Full lahori sher lag rahe o, zero burger vibes aaj!`,
      englishTranslation: `Total boss vibes today, bro—${score}%! Pure local energy with zero posh-city Urdu slip-ups!`,
      mascotMood: 'toast',
      verdictStamp: 'Certified Sher',
    };
  }

  // TIER 2: 75 - 94% (Good / Minor Slips)
  if (score >= 75) {
    if (input.persona === 'dramatic_phupho') {
      const slipClause = caughtRoman
        ? `Bas ${caughtRoman} ne thoda rang kharab kita`
        : `Par ik do ghaltiyan taan reh hi gaiyan`;
      return {
        persona: personaMeta,
        romanPunjabi: `Haan theek ${isCop}, ${score}% aa gaye... ${slipClause}, te Saima di beti taan 100% lendi ${pastVerb}!`,
        englishTranslation: `Sure, ${score}% is decent... ${
          caughtRoman
            ? `just ${caughtRoman.replace(" te ", " and ")} spoiled the flavor a bit`
            : 'a couple of slips still snuck in'
        }, though Cousin Saima’s daughter always got 100%!`,
        mascotMood: 'wink',
        verdictStamp: 'Almost Cousin-Level',
      };
    }

    if (input.persona === 'strict_taya') {
      const fixText = firstSwap
        ? `${firstSwap} laaya karo.`
        : `Zabaan hor saaf rakho.`;
      return {
        persona: personaMeta,
        romanPunjabi: `${score}% changaa ${isCop}, par adab naal ${respectYou} hor behtar kar sakde o. ${fixText}`,
        englishTranslation: `${score}% is solid, yet with care you can do cleaner. ${
          swaps[0]
            ? `Use '${swaps[0].punjabi}' instead of '${swaps[0].urdu}'.`
            : 'Keep your speech sharper.'
        }`,
        mascotMood: 'wink',
        verdictStamp: 'Taya’s Nod',
      };
    }

    return {
      persona: personaMeta,
      romanPunjabi: `Heavy scene ${isCop} yaar, ${score}%! ${
        caughtRoman
          ? `Bas ${caughtRoman} ne thoda PTV anchor bana ditta, baaki fit ${isCop}!`
          : `Bas thodi hor practice te full ustad ban jaaoge!`
      }`,
      englishTranslation: `Looking solid, buddy—${score}%! ${
        caughtRoman
          ? `Only ${caughtRoman.replace(" te ", " and ")} gave slight TV-anchor energy, otherwise clean!`
          : 'Just a tiny bit more practice and you’ll be unstoppable!'
      }`,
      mascotMood: 'happy',
      verdictStamp: 'Almost Heavyweight',
    };
  }

  // TIER 3: 45 - 74% (Challan / Needs Work)
  if (score >= 45) {
    if (input.persona === 'dramatic_phupho') {
      return {
        persona: personaMeta,
        romanPunjabi: `Haaye main mar jaan, sirf ${score}%?! ${
          caughtRoman
            ? `${caughtRoman} sun ke meri saas behosh ho jaani ${pastVerb}!`
            : `Inna kacha haath Punjabi vich!`
        }`,
        englishTranslation: `*Dramatic gasp* Only ${score}%?! ${
          caughtRoman
            ? `Hearing ${caughtRoman.replace(" te ", " and ")} would make my mother-in-law faint!`
            : 'How is your Punjabi still this shaky?!'
        }`,
        mascotMood: 'shocked',
        verdictStamp: 'Phupho Heartbreak',
      };
    }

    if (input.persona === 'strict_taya') {
      return {
        persona: personaMeta,
        romanPunjabi: `${score}% naal chaah nai mildi! ${
          firstSwap
            ? `Sidha bolo: ${firstSwap}—Urdu mix na karo!`
            : `Pehlaan '${respectYou}' te khalis lafz sikho, fer gall karna.`
        }`,
        englishTranslation: `${score}% won’t even earn you a cup of chai! ${
          swaps[0]
            ? `Keep it straight: use '${swaps[0].punjabi}' instead of '${swaps[0].urdu}'—stop mixing Urdu!`
            : `Master '${respectYou}' and pure words first, then talk.`
        }`,
        mascotMood: 'shocked',
        verdictStamp: 'Taya’s Lecture',
      };
    }

    return {
      persona: personaMeta,
      romanPunjabi: `Oye news anchor sahab, ${score}%?! ${
        caughtRoman
          ? `${caughtRoman} maar ke Pindi Express nu Urdu Express bana ditta!`
          : `Thoda dhaba mode on karo yaar, chill ho ke try maro!`
      }`,
      englishTranslation: `Whoa there, Mr. News Anchor—${score}%?! ${
        caughtRoman
          ? `Dropping ${caughtRoman.replace(" te ", " and ")} turned Pindi Express into Urdu Express!`
          : 'Switch on dhaba mode, relax, and run it back!'
      }`,
      mascotMood: 'shocked',
      verdictStamp: 'News Anchor Alert',
    };
  }

  // TIER 4: 0 - 44% (Full Impound / Low Accuracy)
  if (input.persona === 'dramatic_phupho') {
    return {
      persona: personaMeta,
      romanPunjabi: `Tauba tauba, ${score}%! ${
        caughtRoman
          ? `${caughtRoman}—`
          : ''
      }Allah khair kare, khandaan di naak katwa ditti! Chacha de kol beh ke sabaq parho!`,
      englishTranslation: `God forbid, ${score}%! ${
        caughtRoman ? `All that ${caughtRoman.replace(" te ", " and ")}—` : ''
      }you’ve embarrassed the whole family! Sit down with Uncle right now and study!`,
      mascotMood: 'shocked',
      verdictStamp: 'Family Emergency',
    };
  }

  if (input.persona === 'strict_taya') {
    return {
      persona: personaMeta,
      romanPunjabi: `Bas karo, ${score}%?! ${
        caughtRoman
          ? `${caughtRoman} sun ke lagda Islamabad di khabarnama chal rya ${isCop}.`
          : `Eh kamm Lahore de gate bahar hi chhad aao.`
      } Kal dobara test hovega!`,
      englishTranslation: `Enough, ${score}%?! ${
        caughtRoman
          ? `Hearing ${caughtRoman.replace(" te ", " and ")} sounds like an Islamabad evening news broadcast.`
          : 'Leave that outside the Lahore city gate.'
      } Re-test tomorrow morning!`,
      mascotMood: 'shocked',
      verdictStamp: 'Thana Impound',
    };
  }

  return {
    persona: personaMeta,
    romanPunjabi: `Brooo ${score}%?! ${
      caughtRoman
        ? `${caughtRoman} naal taan pura PTV News bulletin parh ditta!`
        : `Koi nahi yaar, dhabe te ik kadak chaah peeke fer retry maarde aan!`
    }`,
    englishTranslation: `Brooo ${score}%?! ${
      caughtRoman
        ? `With ${caughtRoman.replace(" te ", " and ")}, you basically just anchored the whole PTV News bulletin!`
        : 'No stress though—grab a strong chai and run that back!'
    }`,
    mascotMood: 'shocked',
    verdictStamp: 'PTV News Mode',
  };
}
