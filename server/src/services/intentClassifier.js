import logger from '../config/logger.js';

/**
 * Intent Classifier
 * 
 * Classifies user queries into intent categories to route them appropriately:
 *   - FAQ: static, known answers (dates, locations, general info)
 *   - WORKFLOW: user wants to start or continue a process (registration, nomination)
 *   - ELIGIBILITY: checking if they can vote/stand
 *   - LOCATION: polling booth, constituency queries
 *   - AI: general / complex queries → send to Gemini
 */

const INTENT_PATTERNS = {
  registration: {
    patterns: [
      /\b(register|registration|enrol|enroll|sign up|voter\s*id|new voter|form\s*6)\b/i,
      /\b(कैसे\s*रजिस्टर|पंजीकरण|मतदाता\s*पहचान)\b/i, // Hindi
      /\b(నమోదు|ఓటరు\s*గుర్తింపు)\b/i, // Telugu
    ],
    intent: 'workflow',
    subIntent: 'voter_registration',
  },
  nomination: {
    patterns: [
      /\b(nominate|nomination|candidate|stand for election|contest|file nomination)\b/i,
      /\b(उम्मीदवार|नामांकन|चुनाव लड़)\b/i,
      /\b(అభ్యర్థి|నామినేషన్)\b/i,
    ],
    intent: 'workflow',
    subIntent: 'candidate_nomination',
  },
  dates: {
    patterns: [
      /\b(date|when|deadline|schedule|timeline|last date|कब|तारीख|ఎప్పుడు|తేదీ)\b/i,
    ],
    intent: 'faq',
    subIntent: 'dates',
  },
  eligibility: {
    patterns: [
      /\b(eligible|eligibility|can i vote|age|criteria|qualify|पात्र|उम्र|అర్హత|వయస్సు)\b/i,
    ],
    intent: 'eligibility',
    subIntent: 'eligibility_check',
  },
  location: {
    patterns: [
      /\b(polling booth|polling station|where.*vote|booth|constituency|polling|मतदान केंद्र|बूथ|పోలింగ్\s*బూత్)\b/i,
    ],
    intent: 'location',
    subIntent: 'polling_booth',
  },
  results: {
    patterns: [
      /\b(result|winner|who won|outcome|count|परिणाम|नतीजे|ఫలితాలు)\b/i,
    ],
    intent: 'faq',
    subIntent: 'results',
  },
  documents: {
    patterns: [
      /\b(document|id proof|aadhaar|pan|upload|attach|दस्तावेज|आधार|పత్రాలు|ఆధార్)\b/i,
    ],
    intent: 'faq',
    subIntent: 'documents',
  },
  grievance: {
    patterns: [
      /\b(complaint|grievance|report|fraud|issue|problem|शिकायत|समस्या|ఫిర్యాదు|సమస్య)\b/i,
    ],
    intent: 'workflow',
    subIntent: 'grievance',
  },
};

/**
 * Classify user query into an intent.
 * @param {string} query 
 * @returns {{ intent: string, subIntent: string, confidence: number }}
 */
export const classifyIntent = (query) => {
  if (!query || typeof query !== 'string') {
    return { intent: 'ai', subIntent: 'general', confidence: 0 };
  }

  const normalizedQuery = query.toLowerCase().trim();

  for (const [category, config] of Object.entries(INTENT_PATTERNS)) {
    for (const pattern of config.patterns) {
      if (pattern.test(normalizedQuery)) {
        logger.debug(`Intent classified: ${category} → ${config.intent}/${config.subIntent}`);
        return {
          intent: config.intent,
          subIntent: config.subIntent,
          confidence: 0.85,
          category,
        };
      }
    }
  }

  // Default: route to AI
  return { intent: 'ai', subIntent: 'general', confidence: 0.5 };
};

/**
 * Detect language from text (simple heuristic).
 */
export const detectLanguage = (text) => {
  if (!text) return 'en';

  // Hindi (Devanagari range)
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  // Telugu range
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te';

  return 'en';
};
