import { CATEGORY_MAP } from '../data/categories';
import type { ServiceCategoryId } from '../types/homenext';

const CATEGORY_KEYWORDS: Array<{ category: ServiceCategoryId; patterns: RegExp[] }> = [
  {
    category: 'AC Repair & Servicing',
    patterns: [
      /\bac\b/i,
      /\bair\s*condition/i,
      /\bsplit\s*unit\b/i,
      /\bwindow\s*ac\b/i,
      /\bcompressor\b/i,
      /\brefrigerant\b/i,
      /\bcooling\b/i,
      /\bevaporator\b/i,
      /\bcondenser\b/i,
      /\bthermostat\b/i,
      /\bthanda\b/i,
      /एसी|एयर\s*कंडीशन|ठंडा|कंप्रेसर|कूलिंग/,
    ],
  },
  {
    category: 'Water Purifier',
    patterns: [
      /\bro\b/i,
      /\bwater\s*purifier\b/i,
      /\btds\b/i,
      /\buv\s*filter\b/i,
      /\bmembrane\b/i,
      /\bpurifier\b/i,
      /आरओ|वाटर\s*प्यूरीफायर|प्यूरीफायर|टीडीएस/,
    ],
  },
  {
    category: 'Plumbing',
    patterns: [
      /\bplumb/i,
      /\bpipe\b/i,
      /\btap\b/i,
      /\bfaucet\b/i,
      /\bsink\b/i,
      /\bdrain\b/i,
      /\bleak/i,
      /\bpaani\b/i,
      /\bnal\b/i,
      /\btapak/i,
      /\bflush\b/i,
      /\btoilet\b/i,
      /\bshower\b/i,
      /\bvalve\b/i,
      /\bgeyser\s*pipe\b/i,
      /प्लंबर|प्लंबिंग|नल|टोंटी|सिंक|पाइप|टपक|लीक|नाली|पानी\s*टपक/,
    ],
  },
  {
    category: 'Electrical',
    patterns: [
      /\belectric/i,
      /\bswitchboard\b/i,
      /\bswitch\b/i,
      /\bsocket\b/i,
      /\bmcb\b/i,
      /\brccb\b/i,
      /\bbreaker\b/i,
      /\bspark/i,
      /\bwiring\b/i,
      /\bwire\b/i,
      /\bshort\s*circuit\b/i,
      /\bpower\s*trip/i,
      /\binverter\b/i,
      /\bvoltage\b/i,
      /\bfuse\b/i,
      /\bbijli\b/i,
      /बिजली|स्विच|सॉकेट|एमसीबी|स्पार्क|तार|वायरिंग|शॉर्ट\s*सर्किट|इलेक्ट्रिक/,
    ],
  },
  {
    category: 'Appliance Repair',
    patterns: [
      /\bwashing\s*machine\b/i,
      /\brefrigerator\b/i,
      /\bfridge\b/i,
      /\bmicrowave\b/i,
      /\bdishwasher\b/i,
      /\bgeyser\b/i,
      /\boven\b/i,
      /\bchimney\s*motor\b/i,
      /\bappliance\b/i,
      /\bdryer\b/i,
      /वॉशिंग\s*मशीन|फ्रिज|माइक्रोवेव|गीजर|ओवन|डिजिटल\s*उपकरण/,
    ],
  },
  {
    category: 'Pest Control',
    patterns: [
      /\bpest\b/i,
      /\bcockroach/i,
      /\btermite/i,
      /\bbedbug/i,
      /\bant\b/i,
      /\bants\b/i,
      /\bmosquito/i,
      /\brat\b/i,
      /\bdeemak\b/i,
      /कॉकरोच|दीमक|खटमल|चूहा|मच्छर|कीड़े|पेस्ट\s*कंट्रोल/,
    ],
  },
  {
    category: 'Bathroom Cleaning',
    patterns: [
      /\bbathroom\b/i,
      /\bwashroom\b/i,
      /\bgrout\b/i,
      /\blimescale\b/i,
      /\bhard\s*water\b/i,
      /बाथरूम|वॉशरूम|टाइल\s*दाग/,
    ],
  },
  {
    category: 'Kitchen Cleaning',
    patterns: [
      /\bkitchen\b/i,
      /\bchimney\b/i,
      /\bhob\b/i,
      /\bgrease\b/i,
      /\bstove\b/i,
      /\brasoi\b/i,
      /रसोई|किचन|चिमनी|चिकनाई|चूल्हा/,
    ],
  },
  {
    category: 'Home Cleaning',
    patterns: [
      /\bclean/i,
      /\bsofa\b/i,
      /\bcarpet\b/i,
      /\bupholstery\b/i,
      /\bdeep\s*clean\b/i,
      /\bfloor\b/i,
      /\bsafai\b/i,
      /सफाई|सोफा|कालीन|फर्श|डीप\s*क्लीन/,
    ],
  },
  {
    category: 'Painting',
    patterns: [
      /\bpaint/i,
      /\bwall\b/i,
      /\bdamp/i,
      /\bputty\b/i,
      /\bprimer\b/i,
      /\bwaterproof/i,
      /\bpeel/i,
      /\bseelan\b/i,
      /पेंट|दीवार|सीलन|पुट्टी|प्राइमर|रंगाई/,
    ],
  },
  {
    category: 'Carpentry',
    patterns: [
      /\bcarpent/i,
      /\bwood/i,
      /\bdoor\b/i,
      /\bhinge/i,
      /\bcabinet\b/i,
      /\bdrawer\b/i,
      /\block\b/i,
      /\bfurniture\b/i,
      /\bdarwaza\b/i,
      /\blakdi\b/i,
      /बढ़ई|कारपेंटर|लकड़ी|दरवाजा|अलमारी|दराज|ताला|फर्नीचर/,
    ],
  },
  {
    category: 'Salon & Beauty',
    patterns: [
      /\bsalon\b/i,
      /\bhaircut\b/i,
      /\bfacial\b/i,
      /\bwaxing\b/i,
      /\bgrooming\b/i,
      /\bskincare\b/i,
      /सैलून|बाल\s*कट|फेशियल|ग्रूमिंग/,
    ],
  },
];

export function inferCategoryFromText(text: string): ServiceCategoryId | null {
  const normalized = text.trim();
  if (!normalized) return null;

  for (const entry of CATEGORY_KEYWORDS) {
    if (entry.patterns.some((regex) => regex.test(normalized))) {
      return entry.category;
    }
  }
  return null;
}

export interface OfflineGuidance {
  category: ServiceCategoryId;
  title: string;
  intro: string;
  questionsToConsider: string[];
  safetyWatchouts: string[];
  checklistTitle: string;
}

export function buildOfflineGuidance(category: ServiceCategoryId): OfflineGuidance {
  const info = CATEGORY_MAP[category] || CATEGORY_MAP['Other Services'];
  return {
    category: info.id,
    title: `Offline Guidance — ${info.id}`,
    intro:
      'Live AI conversation is temporarily unavailable, so HomeNext cannot inspect live details right now. Here is verified category guidance to help you observe and prepare without guessing or rushing into a booking.',
    questionsToConsider: info.keyQuestions,
    safetyWatchouts: info.safetyWatchouts,
    checklistTitle: `${info.id} Preparation Checklist`,
  };
}
