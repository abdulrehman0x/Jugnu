export type Dialect = 'majhi' | 'pothohari';

export type ScaffoldingStage = 1 | 2 | 3;
// Stage 1: Shahmukhi + Diacritics + Roman Punjabi
// Stage 2: Shahmukhi + Roman Punjabi
// Stage 3: Pure Unvoweled Shahmukhi (Ustad Mode)

export type RegisterType = 'formal' | 'casual' | 'universal';

export interface WordToken {
  id: string;
  shahmukhiVoweled: string;
  shahmukhiPlain: string;
  roman: string;
  gloss: string;
}

export interface DialectPhraseVariant {
  shahmukhiVoweled: string;
  shahmukhiPlain: string;
  roman: string;
  wordBreakdown: WordToken[];
  dialectNote?: string;
}

export interface PhraseEntry {
  id: string;
  unitId: string;
  lessonId: string;
  english: string;
  register: RegisterType;
  majhi: DialectPhraseVariant;
  pothohari: DialectPhraseVariant;
  urduComparison: {
    urduShahmukhi: string;
    urduRoman: string;
    tip: string;
  };
  culturalNote: string;
}

export type ExerciseType =
  | 'tile_builder'
  | 'nuqta_detective'
  | 'false_friend_match'
  | 'dhaba_dialogue'
  | 'register_card';

export interface TileBuilderExercise {
  id: string;
  type: 'tile_builder';
  phraseId: string;
  promptEnglish: string;
  contextHint: string;
  distractorTokens: WordToken[];
}

export interface NuqtaDetectiveExercise {
  id: string;
  type: 'nuqta_detective';
  phraseId: string;
  prompt: string;
  targetLetter: string;
  targetLetterName: string;
  positionLabel: 'Isolated' | 'Initial' | 'Medial' | 'Final';
  sampleWordVoweled: string;
  sampleWordPlain: string;
  sampleWordRoman: string;
  sampleWordMeaning: string;
  options: Array<{
    id: string;
    label: string;
    shahmukhi: string;
    hint: string;
  }>;
  correctOptionId: string;
  explanation: string;
}

export interface FalseFriendPair {
  id: string;
  urduRoman: string;
  urduScript: string;
  punjabiMajhiRoman: string;
  punjabiMajhiScript: string;
  punjabiPothohariRoman: string;
  punjabiPothohariScript: string;
  english: string;
}

export interface FalseFriendMatchExercise {
  id: string;
  type: 'false_friend_match';
  phraseId: string;
  prompt: string;
  pairs: FalseFriendPair[];
  explanation: string;
}

export interface DhabaDialogueExercise {
  id: string;
  type: 'dhaba_dialogue';
  phraseId: string;
  setting: string;
  speakerName: string;
  speakerLineMajhi: DialectPhraseVariant;
  speakerLinePothohari: DialectPhraseVariant;
  speakerLineEnglish: string;
  replyPromptEnglish: string;
  options: Array<{
    id: string;
    majhi: { shahmukhiVoweled: string; shahmukhiPlain: string; roman: string };
    pothohari: { shahmukhiVoweled: string; shahmukhiPlain: string; roman: string };
    english: string;
  }>;
  correctOptionId: string;
  explanation: string;
}

export interface RegisterCardExercise {
  id: string;
  type: 'register_card';
  phraseId: string;
  scenario: string;
  targetRegister: 'formal' | 'casual';
  promptQuestion: string;
  options: Array<{
    id: string;
    majhi: { shahmukhiVoweled: string; shahmukhiPlain: string; roman: string };
    pothohari: { shahmukhiVoweled: string; shahmukhiPlain: string; roman: string };
    registerTag: string;
    english: string;
  }>;
  correctOptionId: string;
  explanation: string;
}

export type Exercise =
  | TileBuilderExercise
  | NuqtaDetectiveExercise
  | FalseFriendMatchExercise
  | DhabaDialogueExercise
  | RegisterCardExercise;

export interface Lesson {
  id: string;
  unitId: string;
  order: number;
  title: string;
  punjabiTitle: string;
  punjabiTitlePlain: string;
  landmark: string;
  subtitle: string;
  estimatedMinutes: number;
  rewardMohars: number;
  exercises: Exercise[];
}

export type CourseLevel = 'A1' | 'A2' | 'B1' | 'C1';

export interface TruckArtSticker {
  id: string;
  unitId: string;
  title: string;
  shahmukhi: string;
  roman: string;
  english: string;
  truckNote: string;
  palette: 'marigold' | 'peacock' | 'phulkari';
}

export interface Unit {
  id: string;
  order: number;
  level: CourseLevel;
  levelLabel: string;
  title: string;
  punjabiTitle: string;
  routeSegment: string;
  description: string;
  grammarSummary: string;
  accentColor: 'marigold' | 'peacock' | 'phulkari';
  sticker: TruckArtSticker;
  lessons: Lesson[];
}

export interface ShahmukhiLetter {
  id: string;
  char: string;
  name: string;
  romanSound: string;
  isPunjabiSpecial: boolean;
  nuqtaHint: string;
  forms: {
    isolated: string;
    initial: string;
    medial: string;
    final: string;
  };
  exampleWord: {
    voweled: string;
    plain: string;
    roman: string;
    english: string;
  };
}
