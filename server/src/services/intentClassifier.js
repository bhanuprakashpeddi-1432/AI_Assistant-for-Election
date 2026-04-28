import { GoogleGenerativeAI } from '@google/generative-ai';
import logger from '../config/logger.js';
import { getRedis } from '../config/redis.js';

/**
 * Gemini-Powered Intent Classifier
 * 
 * Uses Gemini for intelligent intent classification with confidence scoring,
 * falling back to keyword patterns if AI is unavailable.
 */

let genAI = null;
const getGenAI = () => {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return genAI;
};

/**
 * Classification prompt for Gemini.
 */
const CLASSIFICATION_PROMPT = `You are an intent classifier for an Indian Election Assistant. Classify the user's message into ONE of these intents:

INTENTS:
- voter_registration: Questions about registering to vote, voter ID, Form 6
- candidate_nomination: Questions about contesting elections, filing nominations
- dates: Questions about election dates, deadlines, schedules, timelines
- eligibility: Questions about voting eligibility, age requirements, criteria
- polling_booth: Questions about polling station locations, where to vote
- results: Questions about election results, who won, outcomes
- documents: Questions about required documents, ID proof, Aadhaar
- grievance: Complaints, fraud reports, issues with the process
- general: General election information, procedures, or anything else

Respond ONLY with valid JSON:
{"intent": "<intent_name>", "category": "<faq|workflow|eligibility|location|ai>", "confidence": <0.0-1.0>, "language": "<en|hi|te>"}

Category mapping:
- voter_registration, candidate_nomination, grievance → "workflow"
- dates, results, documents → "faq"  
- eligibility → "eligibility"
- polling_booth → "location"
- general → "ai"

User message: `;

/**
 * Keyword-based fallback patterns (used if Gemini is down).
 */
const FALLBACK_PATTERNS = {
  voter_registration: {
    patterns: [
      /\b(register|registration|enrol|enroll|sign up|voter\s*id|new voter|form\s*6)\b/i,
      /\b(कैसे\s*रजिस्टर|पंजीकरण|मतदाता\s*पहचान)\b/i,
      /\b(నమోదు|ఓటరు\s*గుర్తింపు)\b/i,
    ],
    category: 'workflow',
  },
  candidate_nomination: {
    patterns: [
      /\b(nominate|nomination|candidate|stand for election|contest|file nomination)\b/i,
      /\b(उम्मीदवार|नामांकन|चुनाव लड़)\b/i,
      /\b(అభ్యర్థి|నామినేషన్)\b/i,
    ],
    category: 'workflow',
  },
  dates: {
    patterns: [
      /\b(date|when|deadline|schedule|timeline|last date|कब|तारीख|ఎప్పుడు|తేదీ)\b/i,
    ],
    category: 'faq',
  },
  eligibility: {
    patterns: [
      /\b(eligible|eligibility|can i vote|age|criteria|qualify|पात्र|उम्र|అర్హత|వయస్సు)\b/i,
    ],
    category: 'eligibility',
  },
  polling_booth: {
    patterns: [
      /\b(polling booth|polling station|where.*vote|booth|constituency|polling|मतदान केंद्र|बूथ|పోలింగ్\s*బూత్)\b/i,
    ],
    category: 'location',
  },
  results: {
    patterns: [
      /\b(result|winner|who won|outcome|count|परिणाम|नतीजे|ఫలితాలు)\b/i,
    ],
    category: 'faq',
  },
  documents: {
    patterns: [
      /\b(document|id proof|aadhaar|pan|upload|attach|दस्तावेज|आधार|పత్రాలు|ఆధార్)\b/i,
    ],
    category: 'faq',
  },
  grievance: {
    patterns: [
      /\b(complaint|grievance|report|fraud|issue|problem|शिकायत|समस्या|ఫిర్యాదు|సమస్య)\b/i,
    ],
    category: 'workflow',
  },
};

/**
 * Classify using keyword patterns (fallback).
 */
const classifyWithPatterns = (query) => {
  const normalizedQuery = query.toLowerCase().trim();

  for (const [intent, config] of Object.entries(FALLBACK_PATTERNS)) {
    for (const pattern of config.patterns) {
      if (pattern.test(normalizedQuery)) {
        return {
          intent,
          category: config.category,
          confidence: 0.75,
          language: detectLanguage(query),
          method: 'pattern',
        };
      }
    }
  }

  return {
    intent: 'general',
    category: 'ai',
    confidence: 0.5,
    language: detectLanguage(query),
    method: 'fallback',
  };
};

/**
 * Classify intent using Gemini AI.
 * Falls back to pattern matching if Gemini is unavailable.
 */
export const classifyIntent = async (query) => {
  if (!query || typeof query !== 'string') {
    return { intent: 'general', category: 'ai', confidence: 0, language: 'en', method: 'empty' };
  }

  // Check cache first
  const redis = getRedis();
  if (redis) {
    try {
      const cacheKey = `intent:${query.toLowerCase().trim().slice(0, 100)}`;
      const cached = await redis.get(cacheKey);
      if (cached) {
        return { ...JSON.parse(cached), method: 'cache' };
      }
    } catch {
      // cache miss — proceed
    }
  }

  // Try Gemini classification
  try {
    const model = getGenAI().getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: {
        temperature: 0,
        maxOutputTokens: 100,
        responseMimeType: 'application/json',
      },
    });

    const result = await model.generateContent(CLASSIFICATION_PROMPT + query);
    const text = result.response.text().trim();
    const parsed = JSON.parse(text);

    const classification = {
      intent: parsed.intent || 'general',
      category: parsed.category || 'ai',
      confidence: Math.min(1, Math.max(0, parsed.confidence || 0.5)),
      language: parsed.language || detectLanguage(query),
      method: 'gemini',
    };

    // Cache the result (5 minute TTL)
    if (redis) {
      try {
        const cacheKey = `intent:${query.toLowerCase().trim().slice(0, 100)}`;
        await redis.set(cacheKey, JSON.stringify(classification), 'EX', 300);
      } catch {
        // non-critical
      }
    }

    logger.debug(`Intent classified (Gemini): ${classification.intent} [${classification.confidence}]`);
    return classification;
  } catch (error) {
    logger.warn('Gemini intent classification failed, using pattern fallback:', error.message);
    return classifyWithPatterns(query);
  }
};

/**
 * Detect language from text (heuristic + Unicode ranges).
 */
export const detectLanguage = (text) => {
  if (!text) return 'en';

  // Count characters in each script
  const devanagariCount = (text.match(/[\u0900-\u097F]/g) || []).length;
  const teluguCount = (text.match(/[\u0C00-\u0C7F]/g) || []).length;
  const latinCount = (text.match(/[a-zA-Z]/g) || []).length;

  // Return language with most characters
  if (devanagariCount > latinCount && devanagariCount > teluguCount) return 'hi';
  if (teluguCount > latinCount && teluguCount > devanagariCount) return 'te';

  return 'en';
};
