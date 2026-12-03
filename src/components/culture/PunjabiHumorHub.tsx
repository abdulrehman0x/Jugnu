import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Smile,
  Copy,
  Check,
  BookmarkPlus,
  RefreshCw,
  Truck,
  Flame,
  Coffee,
} from 'lucide-react';
import { Dialect, ScaffoldingStage } from '../../types/learning';
import { NastaliqText } from '../shahmukhi/NastaliqText';
import { PhoolPattiCorner, PhoolPattiDivider } from '../heritage/TruckArtFrame';
import { UstadMascot } from '../heritage/UstadMascot';
import { playSoftTapFeedback } from '../../lib/soundEffects';

interface PunjabiHumorHubProps {
  dialect: Dialect;
  scaffolding: ScaffoldingStage;
  soundMuted?: boolean;
  onAddPhraseToDeck: (phraseId: string) => void;
}

interface JugatScenario {
  id: string;
  tag: string;
  title: string;
  setupEnglish: string;
  setupMajhi: { voweled: string; plain: string; roman: string };
  setupPothohari: { voweled: string; plain: string; roman: string };
  comebackMajhi: { voweled: string; plain: string; roman: string };
  comebackPothohari: { voweled: string; plain: string; roman: string };
  comebackEnglish: string;
  humorNote: string;
  relatedPhraseId: string;
  relatedPhraseLabel: string;
}

const JUGAT_SCENARIOS: JugatScenario[] = [
  {
    id: 'late-friend',
    tag: 'Lahori Standard Time',
    title: '“Bro, 5 minutes away!” (2 hours ago)',
    setupEnglish: 'Your friend texts “Reaching in 5 minutes!” while still brushing his teeth at home.',
    setupMajhi: {
      voweled: 'یار، بَس پَنج مِنٹ وِچ پُہنچ گِیا!',
      plain: 'یار، بس پنج منٹ وچ پہنچ گیا!',
      roman: 'Yaar, bass panj minute vich pohnch gya!',
    },
    setupPothohari: {
      voweled: 'بیلی، بَس پَنج مِنٹ وِچ آ گِیا!',
      plain: 'بیلی، بس پنج منٹ وچ آ گیا!',
      roman: 'Beli, bass panj minute vich aa gya!',
    },
    comebackMajhi: {
      voweled: 'بھائیا، تیری گَلّ تاں راوی توں وی لَمّی ہو گَئی اے—چاہ ٹھَنڈی ہو گَئی!',
      plain: 'بھائیا، تیری گل تاں راوی توں وی لمی ہو گئی اے—چاہ ٹھنڈی ہو گئی!',
      roman: 'Bhaaiya, teri gall taan Ravi ton wi lammi ho gayi ae—chaah ṭhandi ho gayi!',
    },
    comebackPothohari: {
      voweled: 'بیلی، تَیری گَلّ تاں جِہلم توں وی لَمّی ہو گَئی اے—چاہ ٹھَنڈی ہو گَئی!',
      plain: 'بیلی، تیری گل تاں جہلم توں وی لمی ہو گئی اے—چاہ ٹھنڈی ہو گئی!',
      roman: 'Beli, teri gall taan Jhelum ton wi lammi ho gayi e—chaah ṭhandi ho gayi!',
    },
    comebackEnglish: 'Buddy, your excuse is longer than the river—the chai has gone cold!',
    humorNote: 'In Punjabi hangout culture, blaming cold chai hits harder than any clock.',
    relatedPhraseId: 'p-1008',
    relatedPhraseLabel: 'Apologize for being late (p-1008)',
  },
  {
    id: 'wedding-auntie',
    tag: 'Desi Shaadi Classic',
    title: 'Auntie asks: “When is YOUR wedding?”',
    setupEnglish: 'You are peacefully eating biryani at a cousin’s mehndi when Auntie strikes.',
    setupMajhi: {
      voweled: 'ماشاءاللہ! پُتّر، ہُݨ تیری واری کَدوں آؤندی پَئی اے؟',
      plain: 'ماشاءاللہ! پتر، ہݨ تیری واری کدوں آؤندی پئی اے؟',
      roman: 'MashaAllah! Puttar, huṇ teri waari kadon aaundi payi ae?',
    },
    setupPothohari: {
      voweled: 'ماشاءاللہ! پُتّر، ہُوݨ تَیری واری کَدوں آؤنی اے؟',
      plain: 'ماشاءاللہ! پتر، ہوݨ تیری واری کدوں آؤنی اے؟',
      roman: 'MashaAllah! Puttar, huuṇ teri waari kadon aauni e?',
    },
    comebackMajhi: {
      voweled: 'خالہ جی، جَدوں کَڑَک دُدھ پَتّی دی خُوشبو پَہلاں ویاہ نُوں راضی ہووے گی!',
      plain: 'خالہ جی، جدوں کڑک ددھ پتی دی خوشبو پہلاں ویاہ نوں راضی ہووے گی!',
      roman: 'Khala jee, jadon kaṛak dudh patti di khushboo pehlaan vyaah nu raazi howe gi!',
    },
    comebackPothohari: {
      voweled: 'خالہ جی، پَہلاں اِک پَلَیٹ گَرم جَلیبیاں تاں مِٹّھیاں کَر لَئیے!',
      plain: 'خالہ جی، پہلاں اک پلیٹ گرم جلیبیاں تاں مٹھیاں کر لئیے!',
      roman: 'Khala jee, pehlaan ik plate garam jalebiyaan taan miṭṭhiyaan kar laiyye!',
    },
    comebackEnglish: 'Auntie, first let us sweeten the evening with hot jalebis and strong chai!',
    humorNote: 'Polite deflection + offering sweets immediately earns an auntie’s blessing instead of follow-up questions.',
    relatedPhraseId: 'p-1102',
    relatedPhraseLabel: 'Wedding congratulations (p-1102)',
  },
  {
    id: 'last-samosa',
    tag: 'Dhaba Crisis',
    title: 'Someone eyes the last crispy samosa',
    setupEnglish: 'There is one golden aloo samosa left on the plate and four cousins staring at it.',
    setupMajhi: {
      voweled: 'اوئے، اے آخری سَموسہ کِس دا اے؟',
      plain: 'اوئے، اے آخری سموسہ کس دا اے؟',
      roman: 'Oye, ae aakhri samosa kis da ae?',
    },
    setupPothohari: {
      voweled: 'اوئے، اِیہ آخری سَموسہ کُس دا اے؟',
      plain: 'اوئے، ایہ آخری سموسہ کس دا اے؟',
      roman: 'Oye, eh aakhri samosa kus da e?',
    },
    comebackMajhi: {
      voweled: 'اُلٹا چور کوتواݪ نُوں ڈانٹے! تُوں تاں پَہلاں ای دو کھا چَھڈّے نیں!',
      plain: 'الٹا چور کوتواݪ نوں ڈانٹے! توں تاں پہلاں ای دو کھا چھڈے نیں!',
      roman: 'Ulṭa chor kotwaaḷ nu daanṭe! Tu taan pehlaan i do kha chhaḍḍe nen!',
    },
    comebackPothohari: {
      voweled: 'اُلٹا چور کوتواݪ کِی ڈَپّے! تُوں تاں پَہلاں ای دو کھا چَھوڑے نیں!',
      plain: 'الٹا چور کوتواݪ کی ڈپے! توں تاں پہلاں ای دو کھا چھوڑے نیں!',
      roman: 'Ulṭa chor kotwaaḷ ki dappe! Tu taan pehlaan i do kha chhoṛe nen!',
    },
    comebackEnglish: 'The thief scolds the watchman! You already polished off two of them!',
    humorNote: 'Dropping a classic Punjabi proverb over a samosa plate is peak comedic timing.',
    relatedPhraseId: 'p-801',
    relatedPhraseLabel: 'Thief scolds watchman proverb (p-801)',
  },
  {
    id: 'jalebi-pocket',
    tag: 'Food Street Logic',
    title: 'Full from Karahi, then Jalebi arrives',
    setupEnglish: 'Everyone swore they could not eat another bite—until hot saffron jalebi lands on the table.',
    setupMajhi: {
      voweled: 'بَس یار، ہُݨ تاں ساہ وی نَئیں آ رِہا!',
      plain: 'بس یار، ہݨ تاں ساہ وی نئیں آ رہا!',
      roman: 'Bass yaar, huṇ taan saah wi nai aa riha!',
    },
    setupPothohari: {
      voweled: 'بَس بیلی، ہُوݨ تاں ہِک بُورکی وی نَئیں جاندی!',
      plain: 'بس بیلی، ہوݨ تاں ہک بورکی وی نئیں جاندی!',
      roman: 'Bass beli, huuṇ taan hik boorki wi nai jaandi!',
    },
    comebackMajhi: {
      voweled: 'پیٹ تاں بھَر گِیا، پَر جَلیبی دی تھاں ہَےگی اے!',
      plain: 'پیٹ تاں بھر گیا، پر جلیبی دی تھاں ہےگی اے!',
      roman: 'Peṭ taan bhar gya, par jalebi di thaan haigi ae!',
    },
    comebackPothohari: {
      voweled: 'ڈِھڈّ تاں بھَر گِیا، پَر جَلیبی جِتنی جَگہ ہَےگی اے!',
      plain: 'ڈھڈ تاں بھر گیا، پر جلیبی جتنی جگہ ہےگی اے!',
      roman: 'Ḍhiḍḍ taan bhar gya, par jalebi jitni jagah haigi e!',
    },
    comebackEnglish: 'My stomach is full, yet there is always a separate pocket for jalebi!',
    humorNote: 'Notice Pothohari "ḍhiḍḍ" (ڈِھڈّ) — one of the most expressive humorous Punjabi nouns.',
    relatedPhraseId: 'p-1106',
    relatedPhraseLabel: 'Room for jalebi phrase (p-1106)',
  },
  {
    id: 'rickshaw-meter',
    tag: 'Bazaar Diplomacy',
    title: 'Rickshaw Driver quotes double fare',
    setupEnglish: 'You ask for a 5-minute ride to Saddar and hear a heroic price quote.',
    setupMajhi: {
      voweled: 'پاجی، اَجّ تاں ٹریفک بَہت اے—پَنج سَو رُپَئے بَݨدے نیں!',
      plain: 'پاجی، اج تاں ٹریفک بہت اے—پنج سو روپے بݨدے نیں!',
      roman: 'Paaji, ajj taan traffic bohat ae—panj sau rupaye baṇde nen!',
    },
    setupPothohari: {
      voweled: 'بھرا جی، اَجّ تاں رَش بَڑا اے—پَنج سَو رُپَئے بَݨنے نیں!',
      plain: 'بھرا جی، اج تاں رش بڑا اے—پنج سو روپے بݨنے نیں!',
      roman: 'Bhra jee, ajj taan rush baṛa e—panj sau rupaye baṇne nen!',
    },
    comebackMajhi: {
      voweled: 'کُجھ رِعایت کَرو اُستاد جی، اَسی تُہاڈے پُراݨے گاہَک آں—اَسی وی سَدر ای جاݨا اے!',
      plain: 'کجھ رعایت کرو استاد جی، اسی تہاڈے پراݨے گاہک آں—اسی وی صدر ای جاݨا اے!',
      roman: 'Kujh riaayat karo Ustad jee, assi tuhaaḍe puraaṇe gaahak aan—assi wi Saddar i jaaṇa ae!',
    },
    comebackPothohari: {
      voweled: 'کُجھ رِعایت کَرو اُستاد جی، اَساں تُساں دے پُراݨے گاہَک آں!',
      plain: 'کجھ رعایت کرو استاد جی، اساں تساں دے پراݨے گاہک آں!',
      roman: 'Kujh riaayat karo Ustad jee, assaan tussaan de puraaṇe gaahak aan!',
    },
    comebackEnglish: 'Give a fair discount, Ustad jee—we are regular riders even on our first trip!',
    humorNote: 'Calling the driver "Ustad jee" + claiming to be an "old customer" melts 30% off the fare instantly.',
    relatedPhraseId: 'p-502',
    relatedPhraseLabel: 'Bazaar discount phrase (p-502)',
  },
];

interface TruckQuote {
  id: string;
  label: string;
  voweled: string;
  plain: string;
  roman: string;
  english: string;
}

const TRUCK_QUOTES: TruckQuote[] = [
  {
    id: 'tq-1',
    label: 'Highway Classic',
    voweled: 'ہَسّ کے لَنگھ جا، ویکھ کے نہ سَڑ',
    plain: 'ہس کے لنگھ جا، ویکھ کے نہ سڑ',
    roman: 'Hass ke langh ja, vekh ke na saṛ',
    english: 'Pass by smiling, do not burn with jealousy.',
  },
  {
    id: 'tq-2',
    label: 'Chai Fuel',
    voweled: 'گَڈّی ڈِیزل تے، تے ڈرائیور کَڑَک چاہ تے چَلدا اے',
    plain: 'گڈی ڈیزل تے، تے ڈرائیور کڑک چاہ تے چلدا اے',
    roman: 'Gaḍḍi diesel te, te driver kaṛak chaah te chalda ae',
    english: 'The truck runs on diesel; the driver runs on strong chai.',
  },
  {
    id: 'tq-3',
    label: 'Horn Poetry',
    voweled: 'ہارن ہَولی وَجا، پَنجاب سَیٹ کر رِہا اے!',
    plain: 'ہارن ہولی وجا، پنجاب سیٹ کر رہا اے!',
    roman: 'Horn hauli waja, Punjab set kar riha ae!',
    english: 'Honk gently—Punjab is vibing!',
  },
  {
    id: 'tq-4',
    label: 'Ammi’s Blessing',
    voweled: 'ماں دی دُعا، جَنّت دی ہَوا',
    plain: 'ماں دی دعا، جنت دی ہوا',
    roman: 'Maan di dua, jannat di hawa',
    english: 'A mother’s prayer is the breeze of paradise.',
  },
  {
    id: 'tq-5',
    label: 'Honest Hustle',
    voweled: 'مِحنت کَر حَسَد نہ کَر، رَبّ دَیندا اے',
    plain: 'محنت کر حسد نہ کر، رب دیندا اے',
    roman: 'Mehnat kar hasad na kar, Rabb denda ae',
    english: 'Work hard, never envy; God provides.',
  },
  {
    id: 'tq-6',
    label: 'Jalebi Philosophy',
    voweled: 'جَلیبیاں وانگوں گَلّاں نہ گُھماؤ، ہارن دے کے لَنگھ جاؤ!',
    plain: 'جلیبیاں وانگوں گلاں نہ گھماؤ، ہارن دے کے لنگھ جاؤ!',
    roman: 'Jalebiyaan waangun gallaan na ghumao, horn de ke langh jaao!',
    english: 'Don’t twist words like jalebis—honk and overtake!',
  },
];

const PLAQUE_PALETTES = {
  marigold: {
    label: 'Marigold',
    header: 'bg-[#F59E0B] text-[#1C1917]',
    body: 'bg-[#FFFBEB]',
    accent: 'text-[#EA580C]',
  },
  peacock: {
    label: 'Peacock',
    header: 'bg-[#0D9488] text-white',
    body: 'bg-[#CCFBF1]',
    accent: 'text-[#0F766E]',
  },
  phulkari: {
    label: 'Phulkari',
    header: 'bg-[#DB2777] text-white',
    body: 'bg-[#FCE7F3]',
    accent: 'text-[#BE185D]',
  },
};

const ROUTE_SIGNS = [
  'Rawalpindi → Lahore Express',
  'GT Road Chai Cruiser',
  'Gawalmandi Jalebi Special',
  'Multan → Islamabad Rocket',
];

interface ExclamationCard {
  id: string;
  vibe: string;
  voweled: string;
  plain: string;
  roman: string;
  literal: string;
  meaning: string;
  whenToDropIt: string;
  phraseId: string;
}

const EXCLAMATIONS: ExclamationCard[] = [
  {
    id: 'ex-oye',
    vibe: 'Peak Hype',
    voweled: 'اوئے ہوئے! چھا گَئے گُرو!',
    plain: 'اوئے ہوئے! چھا گئے گرو!',
    roman: 'Oye hoye! Chhaa gaye guru!',
    literal: 'Oh wow! You overshadowed everyone, master!',
    meaning: 'You completely crushed it!',
    whenToDropIt: 'When your friend nails a cricket catch or brings hot samosas unannounced.',
    phraseId: 'p-1201',
  },
  {
    id: 'ex-khaak',
    vibe: 'Dramatic Complaint',
    voweled: 'اے کیہڑی چاہ اے؟ بَس گرم پاݨی اے!',
    plain: 'اے کیہڑی چاہ اے؟ بس گرم پاݨی اے!',
    roman: 'Ae kehṛi chaah ae? Bass garam paaṇi ae!',
    literal: 'What kind of tea is this? Just hot water!',
    meaning: 'This tea is tragically weak!',
    whenToDropIt: 'When someone serves watery tea instead of proper buffalo-milk doodh patti.',
    phraseId: 'p-106',
  },
  {
    id: 'ex-sir',
    vibe: 'Royal Hospitality',
    voweled: 'سِر اَکّھاں تے!',
    plain: 'سر اکھاں تے!',
    roman: 'Sir akkhaan te!',
    literal: 'Upon my head and eyes!',
    meaning: 'It would be my absolute honor!',
    whenToDropIt: 'Accepting a request from an elder or welcoming guests to your home.',
    phraseId: 'p-1009',
  },
  {
    id: 'ex-swaad',
    vibe: 'Food Euphoria',
    voweled: 'کھاݨے دا سَواد آ گِیا!',
    plain: 'کھاݨے دا سواد آ گیا!',
    roman: 'Khaaṇe da swaad aa gya!',
    literal: 'The flavor of the food arrived!',
    meaning: 'This meal is out of this world!',
    whenToDropIt: 'Right after your first bite of crispy paratha or sizzling seekh kebab.',
    phraseId: 'p-110',
  },
];

export const PunjabiHumorHub: React.FC<PunjabiHumorHubProps> = ({
  dialect,
  scaffolding,
  soundMuted = false,
  onAddPhraseToDeck,
}) => {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [savedPhraseIds, setSavedPhraseIds] = useState<string[]>([]);

  const [selectedQuoteId, setSelectedQuoteId] = useState(TRUCK_QUOTES[0].id);
  const [selectedPalette, setSelectedPalette] = useState<'marigold' | 'peacock' | 'phulkari'>('marigold');
  const [routeSign, setRouteSign] = useState(ROUTE_SIGNS[0]);
  const [copiedPlaque, setCopiedPlaque] = useState(false);

  const scenario = JUGAT_SCENARIOS[scenarioIdx];
  const setupVariant = dialect === 'majhi' ? scenario.setupMajhi : scenario.setupPothohari;
  const comebackVariant = dialect === 'majhi' ? scenario.comebackMajhi : scenario.comebackPothohari;

  const activeQuote = TRUCK_QUOTES.find((q) => q.id === selectedQuoteId) ?? TRUCK_QUOTES[0];
  const paletteStyle = PLAQUE_PALETTES[selectedPalette];

  const handleSavePhrase = (phraseId: string) => {
    playSoftTapFeedback('tap', soundMuted);
    onAddPhraseToDeck(phraseId);
    setSavedPhraseIds((prev) => (prev.includes(phraseId) ? prev : [...prev, phraseId]));
  };

  const handleCopyPlaque = async () => {
    playSoftTapFeedback('tap', soundMuted);
    const text = `${scaffolding === 1 ? activeQuote.voweled : activeQuote.plain}\n${activeQuote.roman}\n"${activeQuote.english}" — ${routeSign}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedPlaque(true);
      window.setTimeout(() => setCopiedPlaque(false), 2000);
    } catch {
      setCopiedPlaque(true);
      window.setTimeout(() => setCopiedPlaque(false), 2000);
    }
  };

  return (
    <div className="space-y-8">
      {/* Intro Hero Banner */}
      <div className="tactile-card rounded-3xl overflow-hidden bg-[#FFFBEB]">
        <div className="h-2 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
        <div className="p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Lahori &amp; Pindi Cultural Playground</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#1C1917] tracking-tight">
              Chaah, Jugatbaazi &amp; Truck-Art Wit
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
              True Punjabi mastery isn’t just textbook grammar—it’s knowing how to tease a late
              friend over cold chai, parry wedding aunties with grace, and craft legendary GT Road
              truck poetry.
            </p>
          </div>
          <UstadMascot
            mood="wink"
            size="md"
            caption="Zindagi ch jugat te chaah na howe taan maza ki!"
          />
        </div>
      </div>

      {/* SECTION 1: CHACHA'S JUGAT & CHAI COMEBACK GENERATOR */}
      <section className="tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF]">
        <div className="bg-[#EA580C] text-white px-5 py-4 border-b-2 border-[#1C1917] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Smile className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-lg sm:text-xl font-black">
                Ustad’s Jugat &amp; Chai Comeback Generator
              </h2>
              <p className="text-xs font-bold text-[#FEF3C7]">
                Real-life Pakistani comedy scenarios in {dialect === 'majhi' ? 'Majhi' : 'Pothohari'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playSoftTapFeedback('tap', soundMuted);
              setScenarioIdx((i) => (i + 1) % JUGAT_SCENARIOS.length);
            }}
            className="tactile-tile rounded-xl bg-[#FFFFFF] text-[#1C1917] hover:bg-[#FEF3C7] px-3.5 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#EA580C]" aria-hidden="true" />
            <span>Next Comedy Scene</span>
          </button>
        </div>

        <div className="p-5 sm:p-7 space-y-6">
          {/* Scenario Tabs */}
          <div className="flex flex-wrap gap-2">
            {JUGAT_SCENARIOS.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  playSoftTapFeedback('tap', soundMuted);
                  setScenarioIdx(idx);
                }}
                className={`tactile-tile rounded-xl px-3 min-h-[44px] text-xs font-extrabold transition-colors ${
                  idx === scenarioIdx
                    ? 'bg-[#1C1917] text-[#FEF3C7]'
                    : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                }`}
              >
                {item.tag}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={scenario.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.16 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-5"
            >
              {/* Setup Card */}
              <div className="tactile-card rounded-2xl p-5 bg-[#FFFBEB] space-y-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#0F766E]">
                  The Setup · {scenario.title}
                </span>
                <p className="text-xs sm:text-sm font-medium text-[#57534E]">
                  {scenario.setupEnglish}
                </p>
                <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#1C1917] p-4 overflow-visible">
                  <NastaliqText
                    voweled={setupVariant.voweled}
                    plain={setupVariant.plain}
                    roman={setupVariant.roman}
                    scaffolding={scaffolding}
                    size="md"
                  />
                </div>
              </div>

              {/* Comeback Card */}
              <div className="tactile-card rounded-2xl p-5 bg-[#FEF3C7] space-y-3">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
                  Ustad’s Punjabi Comeback
                </span>
                <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#1C1917] p-4 overflow-visible">
                  <NastaliqText
                    voweled={comebackVariant.voweled}
                    plain={comebackVariant.plain}
                    roman={comebackVariant.roman}
                    scaffolding={scaffolding}
                    size="md"
                  />
                  <p className="text-xs sm:text-sm font-extrabold text-[#EA580C] mt-2">
                    “{scenario.comebackEnglish}”
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <p className="text-xs font-semibold text-[#57534E] flex-1">
                    {scenario.humorNote}
                  </p>
                  <button
                    type="button"
                    onClick={() => handleSavePhrase(scenario.relatedPhraseId)}
                    className={`tactile-tile rounded-xl px-3.5 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 ${
                      savedPhraseIds.includes(scenario.relatedPhraseId)
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FFFFFF] hover:bg-[#CCFBF1] text-[#0F766E]'
                    }`}
                  >
                    {savedPhraseIds.includes(scenario.relatedPhraseId) ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Added to Review Deck</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Save Key Phrase</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      <PhoolPattiDivider />

      {/* SECTION 2: TRUCK-ART BUMPER PLAQUE STUDIO */}
      <section className="tactile-card rounded-3xl overflow-hidden bg-[#FFFFFF]">
        <div className="bg-[#0F766E] text-white px-5 py-4 border-b-2 border-[#1C1917] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Truck className="w-5 h-5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-lg sm:text-xl font-black">
                GT Road Truck-Art Plaque Studio
              </h2>
              <p className="text-xs font-bold text-[#CCFBF1]">
                Customize iconic &amp; witty Pakistani bumper calligraphy in live Shahmukhi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleCopyPlaque}
            className="tactile-tile rounded-xl bg-[#FFFFFF] text-[#1C1917] hover:bg-[#FEF3C7] px-3.5 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5"
          >
            {copiedPlaque ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                <span>Copied Plaque!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                <span>Copy Shahmukhi Plaque</span>
              </>
            )}
          </button>
        </div>

        <div className="p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
                1. Choose Truck Couplet
              </p>
              <div className="grid grid-cols-2 gap-2">
                {TRUCK_QUOTES.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setSelectedQuoteId(q.id);
                    }}
                    className={`tactile-tile rounded-xl px-3 min-h-[44px] text-start text-xs font-extrabold ${
                      q.id === selectedQuoteId
                        ? 'bg-[#BE185D] text-white'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    {q.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
                2. Choose Truck Paint Color
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(PLAQUE_PALETTES) as Array<'marigold' | 'peacock' | 'phulkari'>).map(
                  (key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        playSoftTapFeedback('tap', soundMuted);
                        setSelectedPalette(key);
                      }}
                      className={`tactile-tile rounded-xl px-3 min-h-[44px] text-xs font-extrabold ${
                        selectedPalette === key
                          ? 'bg-[#1C1917] text-[#FEF3C7]'
                          : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                      }`}
                    >
                      {PLAQUE_PALETTES[key].label}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-[#57534E]">
                3. Highway Route Plate
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ROUTE_SIGNS.map((route) => (
                  <button
                    key={route}
                    type="button"
                    onClick={() => {
                      playSoftTapFeedback('tap', soundMuted);
                      setRouteSign(route);
                    }}
                    className={`tactile-tile rounded-xl px-3 min-h-[44px] text-start text-xs font-bold ${
                      routeSign === route
                        ? 'bg-[#0F766E] text-white'
                        : 'bg-[#FFFBEB] text-[#1C1917] hover:bg-[#FEF3C7]'
                    }`}
                  >
                    {route}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live Truck Plaque Preview */}
          <div className="lg:col-span-7">
            <div className={`tactile-card rounded-3xl overflow-hidden ${paletteStyle.body}`}>
              <div className="h-2.5 w-full truck-art-ribbon border-b-2 border-[#1C1917]" aria-hidden="true" />
              <div
                className={`${paletteStyle.header} px-5 py-3 border-b-2 border-[#1C1917] flex items-center justify-between gap-2`}
              >
                <span className="text-xs sm:text-sm font-black tracking-wide uppercase">
                  {routeSign}
                </span>
                <span className="text-xs font-extrabold uppercase opacity-90">
                  {activeQuote.label}
                </span>
              </div>
              <div className="p-5 sm:p-8 flex items-start justify-between gap-2 sm:gap-3 overflow-visible">
                <PhoolPattiCorner className="hidden min-[380px]:block" />
                <div className="flex-1 text-center py-3 space-y-2 overflow-visible">
                  <p
                    dir="rtl"
                    lang="pa-Arab"
                    className="nastaliq-text text-2xl sm:text-3xl text-[#1C1917] font-normal"
                  >
                    {scaffolding === 1 ? activeQuote.voweled : activeQuote.plain}
                  </p>
                  {scaffolding !== 3 && (
                    <p className={`text-sm sm:text-base font-extrabold ${paletteStyle.accent}`}>
                      {activeQuote.roman}
                    </p>
                  )}
                  <p className="text-sm font-semibold text-[#1C1917]">
                    “{activeQuote.english}”
                  </p>
                </div>
                <PhoolPattiCorner className="-scale-x-100 hidden min-[380px]:block" />
              </div>
              <div className="px-5 py-3 border-t-2 border-[#1C1917]/15 flex items-center justify-between text-xs font-extrabold text-[#57534E]">
                <span>GT Road Artisan Edition</span>
                <span dir="rtl" lang="pa-Arab" className="nastaliq-compact text-base text-[#1C1917]">
                  رَبّ راکھا
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: DRAMATIC PUNJABI EXCLAMATIONS */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-[#EA580C]" aria-hidden="true" />
          <h2 className="text-xl font-black text-[#1C1917]">
            Dramatic Punjabi Exclamations (Every Tea Table Needs These)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {EXCLAMATIONS.map((item) => {
            const isSaved = savedPhraseIds.includes(item.phraseId);
            return (
              <div
                key={item.id}
                className="tactile-card rounded-2xl p-5 bg-[#FFFBEB] space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#BE185D]">
                      {item.vibe}
                    </span>
                    <Coffee className="w-4 h-4 text-[#D97706]" aria-hidden="true" />
                  </div>
                  <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#1C1917] p-3.5 overflow-visible">
                    <NastaliqText
                      voweled={item.voweled}
                      plain={item.plain}
                      roman={item.roman}
                      scaffolding={scaffolding}
                      size="md"
                    />
                  </div>
                  <p className="text-xs font-bold text-[#57534E]">
                    Literal: <span className="text-[#1C1917]">{item.literal}</span>
                  </p>
                  <p className="text-sm font-extrabold text-[#0F766E]">
                    Real meaning: “{item.meaning}”
                  </p>
                  <p className="text-xs text-[#57534E] leading-relaxed">
                    <span className="font-extrabold text-[#1C1917]">When to drop it:</span> {item.whenToDropIt}
                  </p>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => handleSavePhrase(item.phraseId)}
                    className={`tactile-tile rounded-xl px-3 min-h-[44px] text-xs font-extrabold inline-flex items-center gap-1.5 ${
                      isSaved
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#FFFFFF] hover:bg-[#CCFBF1] text-[#0F766E]'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>In Review Deck</span>
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Practice Related Phrase</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
