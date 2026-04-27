import Election from '../models/Election.js';
import logger from '../config/logger.js';

/**
 * Misinformation Shield Middleware (Enhanced)
 * 
 * Detects date-related questions and injects official election data from the DB
 * (falling back to the JSON file if DB is empty). This ensures the LLM
 * can only reference verified dates when answering true/false claims.
 */
const misinformationShield = async (req, res, next) => {
  try {
    const userQuery = req.body.query || '';
    const lowerQuery = userQuery.toLowerCase();

    // Heuristic to detect date-related or factual claims
    const dateKeywords = ['date', 'when', 'deadline', 'start', 'schedule', 'timeline', 'last date'];
    const claimKeywords = ['true', 'false', 'is it', 'did', 'will', 'correct', 'fact'];

    const isDateQuestion = dateKeywords.some(kw => lowerQuery.includes(kw));
    const isClaim = claimKeywords.some(kw => lowerQuery.includes(kw));

    if (isDateQuestion || isClaim) {
      // Pull official dates from DB first
      let electionData;
      try {
        const elections = await Election.find({ isActive: true })
          .select('name type state registrationDeadline earlyVotingStart electionDay status')
          .lean();

        if (elections.length > 0) {
          electionData = elections;
        }
      } catch {
        // DB might not be available yet — fall through to JSON fallback
      }

      // Fallback to JSON if no DB data
      if (!electionData) {
        const { default: fs } = await import('fs');
        const { default: path } = await import('path');
        const { fileURLToPath } = await import('url');
        const __filename = fileURLToPath(import.meta.url);
        const __dirname = path.dirname(__filename);
        try {
          const jsonPath = path.join(__dirname, '../../data/electionDates.json');
          electionData = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        } catch {
          electionData = [];
        }
      }

      req.misinformationContext = `[Official Election Commission Dates Context — ONLY use these for factual answers: ${JSON.stringify(electionData)}]\n\n`;
    } else {
      req.misinformationContext = '';
    }

    next();
  } catch (error) {
    logger.error('Misinformation shield error:', error);
    req.misinformationContext = '';
    next();
  }
};

export default misinformationShield;
