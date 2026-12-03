import { Dialect } from '../types/learning';
import {
  URDU_TO_PUNJABI_RULES,
  UrduPunjabiRule,
  getDialectReplacement,
} from '../data/urduPoliceRules';
import { UstadMood } from '../components/heritage/UstadMascot';

export interface AnalyzedToken {
  id: string;
  raw: string;
  kind: 'whitespace' | 'punctuation' | 'urdu_violation' | 'punjabi_pure' | 'word';
  leadingPunct?: string;
  coreText?: string;
  trailingPunct?: string;
  rule?: UrduPunjabiRule;
  replacementRoman?: string;
  replacementVoweled?: string;
  replacementPlain?: string;
}

export interface ViolationItem {
  id: string;
  rule: UrduPunjabiRule;
  matchedText: string;
  occurrences: number;
  replacementRoman: string;
  replacementVoweled: string;
  replacementPlain: string;
  challanLine: string;
}

export type VerdictTier =
  | 'clean'
  | 'warning'
  | 'challan'
  | 'impound'
  | 'unrecognized';

export interface PurityInspectionReport {
  originalText: string;
  correctedText: string;
  dialect: Dialect;
  purityScore: number;
  totalWordCount: number;
  punjabiMarkerCount: number;
  violationInstancesCount: number;
  uniqueRulesViolatedCount: number;
  totalFinePkr: number;
  challanNumber: string;
  verdictTier: VerdictTier;
  verdictHeadline: string;
  verdictSubtitle: string;
  mascotMood: UstadMood;
  tokens: AnalyzedToken[];
  violations: ViolationItem[];
  isMostlyScript: boolean;
}

/** Authentic Punjabi words (Roman + Shahmukhi) that earn confidence marks */
const PURE_PUNJABI_MARKERS = new Set<string>([
  // Roman Punjabi markers
  'ki', 'ke', 'ae', 'ne', 'nen', 'changaa', 'changa', 'changi', 'changay', 'par',
  'buha', 'booha', 'laazmi', 'bara', 'bari', 'bare', 'bohta', 'bohti', 'bauh',
  'assi', 'assaan', 'saada', 'sada', 'tuhaada', 'tuhada', 'tusaanda', 'tusi', 'tusaan',
  'vich', 'ch', 'ton', 'nu', 'noon', 'naal', 'te', 'fer', 'hune', 'huṇe', 'huune',
  'hun', 'huṇ', 'huun', 'kadon', 'kithe', 'kuthe', 'kiven', 'kiddaan', 'ethe', 'othe',
  'jamman', 'ikkaa', 'wadh', 'chheti', 'chhetii', 'mehrbani', 'vela', 'vele', 'yaar',
  'beli', 'praa', 'paaji', 'bhaaiya', 'bhra', 'gall', 'gallaan', 'dasso', 'kamm',
  'naan', 'raula', 'sawere', 'saare', 'kujh', 'nai', 'naeen', 'naheen', 'vekho',
  'wekh', 'vekh', 'takko', 'takk', 'si', 'sa', 'say', 'aan', 'haan', 'chaahida',
  'chaahidi', 'pya', 'paya', 'payi', 'paye', 'rya', 'chaah', 'paani', 'paaṇi',
  'maada', 'bhaida', 'oh', 'eh', 'ehda', 'ohda', 'loki', 'lok', 'haiga', 'haigi',
  'dhad', 'dhidd', 'swaad', 'swaadli', 'ghalna', 'aawo', 'paawo', 'karna', 'karaan',
  'karsaan', 'aaso', 'karo', 'kar', 'deyo', 'dayo', 'chhad', 'langh', 'vadda', 'nikka',
  'manda', 'jya', 'jiya', 'karak', 'kaṛak', 'dudh', 'patti', 'band', 'sajjna',
  'milange', 'milaan', 'milsaan', 'taan', 'jay', 'kyon-jo', 'kyon', 'samosa', 'samosay',
  // Shahmukhi markers
  'کی', 'کے', 'اے', 'نیں', 'چنگا', 'چنگی', 'پر', 'بوہا', 'لازمی', 'بڑا', 'بڑی', 'بوہتا',
  'بوہ', 'اسی', 'اساں', 'ساڈا', 'تہاڈا', 'تساں', 'تسی', 'وچ', 'توں', 'نوں', 'نال', 'تے',
  'فیر', 'ہݨے', 'ہوݨے', 'ہݨ', 'ہوݨ', 'کدوں', 'کتھے', 'کیویں', 'کداں', 'ایتھے', 'اوتھے',
  'جماں', 'ودھ', 'چھیتی', 'مہربانی', 'ویلا', 'یار', 'بیلی', 'پھرا', 'بھرا', 'پاجی', 'گل',
  'گلاں', 'دسو', 'کم', 'ناں', 'رولا', 'سویرے', 'سارے', 'کجھ', 'نئیں', 'ویکھو', 'تکو',
  'سی', 'سا', 'سے', 'آں', 'چاہیدا', 'پیا', 'پئی', 'چاہ', 'پاݨی', 'ماڑا', 'بھیڑا',
  'اوہ', 'ایہ', 'اوہدا', 'ایہدا', 'لوک', 'لوکی', 'ہیگا', 'ہیگی', 'سواد', 'تاں', 'جے',
]);

// Strip Arabic/Shahmukhi harakat diacritics for matching
function stripHarakat(text: string): string {
  return text.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
}

// Normalize transliteration variants like ṇ -> n, ṭ -> t, ḍ -> d, ṛ -> r, ݪ -> l
function normalizeRoman(word: string): string {
  return word
    .toLowerCase()
    .replace(/ṇ/g, 'n')
    .replace(/ṭ/g, 't')
    .replace(/ḍ/g, 'd')
    .replace(/ṛ/g, 'r')
    .replace(/ݪ/g, 'l')
    .replace(/’/g, "'");
}

// Build fast lookup tables once
const ROMAN_LOOKUP = new Map<string, UrduPunjabiRule>();
const SCRIPT_LOOKUP = new Map<string, UrduPunjabiRule>();

for (const rule of URDU_TO_PUNJABI_RULES) {
  for (const variant of rule.urduRomanVariants) {
    ROMAN_LOOKUP.set(normalizeRoman(variant), rule);
  }
  for (const scriptVariant of rule.urduScriptVariants) {
    SCRIPT_LOOKUP.set(stripHarakat(scriptVariant), rule);
  }
}

interface MultiWordPattern {
  pattern: RegExp;
  ruleId: string;
}

const MULTIWORD_PATTERNS: MultiWordPattern[] = [
  { pattern: /\b(kyon\s+ke|kyun\s+ke|kyun\s+ki)\b/gi, ruleId: 'rule-kyunki' },
  { pattern: /\b(aap\s+ka|aap\s+ki|aap\s+ke)\b/gi, ruleId: 'rule-tumhara' },
  { pattern: /\b(us\s+ka|us\s+ki|us\s+ke)\b/gi, ruleId: 'rule-uska' },
  { pattern: /\b(is\s+ka|is\s+ki|is\s+ke)\b/gi, ruleId: 'rule-iska' },
  { pattern: /\b(bhai\s+jaan)\b/gi, ruleId: 'rule-bhai' },
];

function matchCapitalization(source: string, target: string): string {
  if (!source || !target) return target;
  const first = source[0];
  if (first >= 'A' && first <= 'Z') {
    return target[0].toUpperCase() + target.slice(1);
  }
  return target;
}

function primaryAutoFixWord(replacementStr: string): string {
  return replacementStr.split('/')[0].trim();
}

function deterministicChallanNumber(text: string): string {
  let hash = 7103;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) % 900000;
  }
  const num = 100000 + Math.abs(hash);
  return `GTR-${num}`;
}

export function inspectPunjabiPurity(
  rawInput: string,
  dialect: Dialect
): PurityInspectionReport {
  const trimmed = rawInput.trim();
  const isMostlyScript = /[\u0600-\u06FF]/.test(trimmed);

  // Pre-normalize multi-word Urdu idioms in Roman text so they are caught cleanly as single units
  let workingText = rawInput;
  const multiWordTokenMap = new Map<string, { raw: string; rule: UrduPunjabiRule }>();
  let multiIdx = 0;

  for (const mw of MULTIWORD_PATTERNS) {
    const rule = URDU_TO_PUNJABI_RULES.find((r) => r.id === mw.ruleId);
    if (!rule) continue;
    workingText = workingText.replace(mw.pattern, (matched) => {
      const marker = `__MW${multiIdx++}__`;
      multiWordTokenMap.set(marker, { raw: matched, rule });
      return marker;
    });
  }

  // Split preserving whitespace chunks
  const rawChunks = workingText.split(/(\s+)/);
  const tokens: AnalyzedToken[] = [];
  const violationTracker = new Map<string, ViolationItem>();

  let totalWordCount = 0;
  let punjabiMarkerCount = 0;
  let violationInstancesCount = 0;
  let totalPenalty = 0;
  let totalFinePkr = 0;

  rawChunks.forEach((chunk, index) => {
    if (!chunk) return;
    if (/^\s+$/.test(chunk)) {
      tokens.push({
        id: `tok-${index}`,
        raw: chunk,
        kind: 'whitespace',
      });
      return;
    }

    // Check multi-word placeholder
    const mwCleanMatch = chunk.match(/^([^\w_]*)(__MW\d+__)([^\w_]*)$/);
    if (mwCleanMatch && multiWordTokenMap.has(mwCleanMatch[2])) {
      const leadingPunct = mwCleanMatch[1] || '';
      const marker = mwCleanMatch[2];
      const trailingPunct = mwCleanMatch[3] || '';
      const info = multiWordTokenMap.get(marker)!;
      const rep = getDialectReplacement(info.rule, dialect);

      totalWordCount += info.raw.split(/\s+/).length;
      violationInstancesCount += 1;
      totalPenalty += info.rule.penalty;
      totalFinePkr += info.rule.finePkr;

      tokens.push({
        id: `tok-${index}`,
        raw: leadingPunct + info.raw + trailingPunct,
        kind: 'urdu_violation',
        leadingPunct,
        coreText: info.raw,
        trailingPunct,
        rule: info.rule,
        replacementRoman: rep.roman,
        replacementVoweled: rep.voweled,
        replacementPlain: rep.plain,
      });

      const existing = violationTracker.get(info.rule.id);
      const fixRoman = primaryAutoFixWord(rep.roman);
      if (existing) {
        existing.occurrences += 1;
      } else {
        violationTracker.set(info.rule.id, {
          id: info.rule.id,
          rule: info.rule,
          matchedText: info.raw,
          occurrences: 1,
          replacementRoman: rep.roman,
          replacementVoweled: rep.voweled,
          replacementPlain: rep.plain,
          challanLine: `Caught using '${info.raw.toLowerCase()}' instead of '${fixRoman}'`,
        });
      }
      return;
    }

    // Standard single token: separate leading/trailing punctuation cleanly (including Arabic/Urdu ، ؛ ؟ ۔)
    const punctMatch = chunk.match(
      /^([.,!?;:'"()[\]{}«»“”‘’—–،؛؟۔-]*)(.+?)([.,!?;:'"()[\]{}«»“”‘’—–،؛؟۔-]*)$/u
    );

    const leadingPunct = punctMatch ? punctMatch[1] : '';
    const core = punctMatch ? punctMatch[2] : chunk;
    const trailingPunct = punctMatch ? punctMatch[3] : '';

    if (!core || /^[.,!?;:'"()[\]{}«»“”‘’—–،؛؟۔-]+$/.test(core)) {
      tokens.push({
        id: `tok-${index}`,
        raw: chunk,
        kind: 'punctuation',
      });
      return;
    }

    totalWordCount += 1;

    const isArabicToken = /[\u0600-\u06FF]/.test(core);
    const normalizedKey = isArabicToken
      ? stripHarakat(core)
      : normalizeRoman(core);

    const matchedRule = isArabicToken
      ? SCRIPT_LOOKUP.get(normalizedKey)
      : ROMAN_LOOKUP.get(normalizedKey);

    if (matchedRule) {
      const rep = getDialectReplacement(matchedRule, dialect);
      violationInstancesCount += 1;
      totalPenalty += matchedRule.penalty;
      totalFinePkr += matchedRule.finePkr;

      tokens.push({
        id: `tok-${index}`,
        raw: chunk,
        kind: 'urdu_violation',
        leadingPunct,
        coreText: core,
        trailingPunct,
        rule: matchedRule,
        replacementRoman: rep.roman,
        replacementVoweled: rep.voweled,
        replacementPlain: rep.plain,
      });

      const existing = violationTracker.get(matchedRule.id);
      const primarySuggestion = isArabicToken
        ? primaryAutoFixWord(rep.plain)
        : primaryAutoFixWord(rep.roman);

      if (existing) {
        existing.occurrences += 1;
      } else {
        violationTracker.set(matchedRule.id, {
          id: matchedRule.id,
          rule: matchedRule,
          matchedText: core,
          occurrences: 1,
          replacementRoman: rep.roman,
          replacementVoweled: rep.voweled,
          replacementPlain: rep.plain,
          challanLine: `Caught using '${
            isArabicToken ? core : core.toLowerCase()
          }' instead of '${primarySuggestion}'`,
        });
      }
      return;
    }

    const isPureMarker = PURE_PUNJABI_MARKERS.has(normalizedKey);
    if (isPureMarker) {
      punjabiMarkerCount += 1;
    }

    tokens.push({
      id: `tok-${index}`,
      raw: chunk,
      kind: isPureMarker ? 'punjabi_pure' : 'word',
      leadingPunct,
      coreText: core,
      trailingPunct,
    });
  });

  // Build corrected sentence
  const correctedText = tokens
    .map((tok) => {
      if (tok.kind !== 'urdu_violation' || !tok.rule) return tok.raw;
      const isArabicToken = /[\u0600-\u06FF]/.test(tok.coreText || '');
      const chosen = isArabicToken
        ? primaryAutoFixWord(tok.replacementPlain || '')
        : matchCapitalization(
            tok.coreText || '',
            primaryAutoFixWord(tok.replacementRoman || '')
          );
      return `${tok.leadingPunct || ''}${chosen}${tok.trailingPunct || ''}`;
    })
    .join('');

  const violations = Array.from(violationTracker.values()).map((v) => ({
    ...v,
    challanLine:
      v.occurrences > 1
        ? `${v.occurrences}× ${v.challanLine}`
        : v.challanLine,
  }));

  // Score calculation:
  // Need at least 2 words and either 1 Punjabi marker or 1 Urdu word detected
  const recognizedSouthAsianWords = punjabiMarkerCount + violationInstancesCount;

  if (totalWordCount < 2 || recognizedSouthAsianWords === 0) {
    return {
      originalText: rawInput,
      correctedText,
      dialect,
      purityScore: 0,
      totalWordCount,
      punjabiMarkerCount,
      violationInstancesCount: 0,
      uniqueRulesViolatedCount: 0,
      totalFinePkr: 0,
      challanNumber: deterministicChallanNumber(trimmed || 'empty'),
      verdictTier: 'unrecognized',
      verdictHeadline: 'Hold On — Speak or Type in Punjabi!',
      verdictSubtitle:
        'Inspector Ustad did not spot recognizable Roman Punjabi or Shahmukhi words yet. Try writing a full Punjabi sentence or tap “Test Mixed Slip”!',
      mascotMood: 'idle',
      tokens,
      violations: [],
      isMostlyScript,
    };
  }

  // Purity formula:
  // Balance penalty against sentence length so a long pure sentence with 1 tiny slip stays ~88%
  // while short Urdu-heavy sentences drop fast.
  const densityPenalty = Math.round(
    (violationInstancesCount / Math.max(totalWordCount, 1)) * 60
  );
  const weightedDeduction = Math.round(totalPenalty * 0.65 + densityPenalty * 0.5);
  const purityBonus =
    violationInstancesCount === 0
      ? 0
      : Math.min(8, Math.floor(punjabiMarkerCount * 1.5));
  const rawScore = 100 - weightedDeduction + purityBonus;
  const purityScore =
    violationInstancesCount === 0
      ? 100
      : Math.max(0, Math.min(94, rawScore));

  let verdictTier: VerdictTier;
  let verdictHeadline: string;
  let verdictSubtitle: string;
  let mascotMood: UstadMood;

  if (purityScore >= 95 && violationInstancesCount === 0) {
    verdictTier = 'clean';
    verdictHeadline = 'Clean Chit · 100% Khālis Punjabi!';
    verdictSubtitle =
      dialect === 'majhi'
        ? 'Lahori traffic checkpoint cleared! Not a single Urdu slip on your tongue—go enjoy hot doodh patti!'
        : 'Pindi-Islamabad checkpoint cleared! Pure Pothohari authenticity—Ustad Jee salutes your fluency!';
    mascotMood = 'toast';
  } else if (purityScore >= 75) {
    verdictTier = 'warning';
    verdictHeadline = 'Verbal Warning · Mostly Pure Punjabi';
    verdictSubtitle = `${violationInstancesCount} Urdu ${
      violationInstancesCount === 1 ? 'slip' : 'slips'
    } spotted on radar. Swap the highlighted words and you’ll sound like a born GT Road local!`;
    mascotMood = 'wink';
  } else if (purityScore >= 45) {
    verdictTier = 'challan';
    verdictHeadline = `Challan Issued · ${violationInstancesCount} Urdu ${
      violationInstancesCount === 1 ? 'Fine' : 'Fines'
    }!`;
    verdictSubtitle =
      'Busted by the Urdu Police! You mixed noticeable Urdu fillers into your Punjabi. Check the ticket below for exact swaps.';
    mascotMood = 'shocked';
  } else {
    verdictTier = 'impound';
    verdictHeadline = 'Full Thana Impound · Heavy Urdu Code-Switch!';
    verdictSubtitle =
      'Sir, this is basically an Islamabad news bulletin in disguise! Apply the pure Punjabi swaps below to reclaim your chaah privileges.';
    mascotMood = 'shocked';
  }

  return {
    originalText: rawInput,
    correctedText,
    dialect,
    purityScore,
    totalWordCount,
    punjabiMarkerCount,
    violationInstancesCount,
    uniqueRulesViolatedCount: violations.length,
    totalFinePkr,
    challanNumber: deterministicChallanNumber(trimmed),
    verdictTier,
    verdictHeadline,
    verdictSubtitle,
    mascotMood,
    tokens,
    violations,
    isMostlyScript,
  };
}
