import { GoogleGenerativeAI } from '@google/generative-ai';
import ChatSession from '../models/ChatSession.js';
import Election from '../models/Election.js';
import { classifyIntent, detectLanguage } from './intentClassifier.js';
import { getRedis } from '../config/redis.js';
import logger from '../config/logger.js';
import { randomUUID as uuidv4 } from 'crypto';

let genAI = null;
const getGenAI = () => {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || 'dummy_key_if_not_set');
  }
  return genAI;
};

const SYSTEM_PROMPT = `You are a neutral, official election assistant for Indian elections. 
Rules:
1. Detect the user's language and respond in the SAME language.
2. Be factually accurate. If unsure, say so.
3. Never show political bias or recommend any party/candidate.
4. If election date data is provided in context, ONLY use that data for factual answers about dates and schedules.
5. For procedural questions (how to register, nominate), provide step-by-step guidance.
6. Be concise but thorough. Use numbered lists for steps.
7. If the user seems to be in a workflow, acknowledge their progress and guide the next step.
8. When answering about election dates, registration deadlines, or voting timelines, always reference the exact dates from the provided election data context.
9. If asked about something outside Indian elections, politely redirect the user.`;

/**
 * Fetch all active election data from the database and format as context.
 */
const getElectionDataContext = async () => {
  try {
    const elections = await Election.find({ isActive: true }).lean();
    if (!elections || elections.length === 0) return '';

    const electionInfo = elections.map(e => {
      const parts = [`Election: ${e.name}`];
      parts.push(`  Type: ${e.type}`);
      if (e.state) parts.push(`  State: ${e.state}`);
      if (e.constituency) parts.push(`  Constituency: ${e.constituency}`);
      parts.push(`  Status: ${e.status}`);
      if (e.registrationDeadline) parts.push(`  Registration Deadline: ${new Date(e.registrationDeadline).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}`);
      if (e.earlyVotingStart) parts.push(`  Early Voting Starts: ${new Date(e.earlyVotingStart).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}`);
      if (e.electionDay) parts.push(`  Election Day: ${new Date(e.electionDay).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}`);
      if (e.resultsDate) parts.push(`  Results Date: ${new Date(e.resultsDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}`);
      if (e.metadata?.description) parts.push(`  Description: ${e.metadata.description}`);
      if (e.metadata?.totalConstituencies) parts.push(`  Total Constituencies: ${e.metadata.totalConstituencies}`);
      if (e.metadata?.totalVoters) parts.push(`  Registered Voters: ${e.metadata.totalVoters}`);
      return parts.join('\n');
    }).join('\n\n');

    return `[OFFICIAL ELECTION DATA — use this to answer questions about dates, deadlines, and schedules:\n${electionInfo}\n]\n\n`;
  } catch (err) {
    logger.warn('Failed to fetch election data for chat context:', err.message);
    return '';
  }
};

/**
 * Get or create a chat session for context memory.
 */
const getOrCreateSession = async (sessionId, userId) => {
  let session = await ChatSession.findOne({ sessionId, isActive: true });
  if (!session) {
    session = await ChatSession.create({
      sessionId,
      userId: userId || undefined,
      messages: [],
      context: {},
    });
  }
  return session;
};

/**
 * Build conversation context from recent messages (last 10).
 */
const buildContextWindow = (session) => {
  const recentMessages = session.messages.slice(-10);
  if (recentMessages.length === 0) return '';

  return recentMessages
    .map(m => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.text}`)
    .join('\n');
};

/**
 * Check Redis cache for common FAQ queries.
 */
const checkCache = async (query) => {
  const redis = getRedis();
  if (!redis) return null;

  try {
    const cacheKey = `chat:${query.toLowerCase().trim().slice(0, 100)}`;
    const cached = await redis.get(cacheKey);
    if (cached) {
      logger.debug('Chat cache hit');
      return JSON.parse(cached);
    }
  } catch {
    // cache miss or error — proceed normally
  }
  return null;
};

/**
 * Cache FAQ responses in Redis (5 minute TTL).
 */
const cacheResponse = async (query, response, intent) => {
  const redis = getRedis();
  if (!redis || intent !== 'faq') return;

  try {
    const cacheKey = `chat:${query.toLowerCase().trim().slice(0, 100)}`;
    await redis.set(cacheKey, JSON.stringify(response), 'EX', 300);
  } catch {
    // non-critical
  }
};

/**
 * Process a chat message with intent routing and context memory.
 */
export const processChat = async ({ query, sessionId, userId, misinformationContext }) => {
  // Generate session ID if not provided
  const sid = sessionId || uuidv4();

  // 1. Classify intent
  const { intent, subIntent, confidence } = classifyIntent(query);
  const language = detectLanguage(query);

  logger.info(`Chat: intent=${intent}/${subIntent}, lang=${language}, session=${sid}`);

  // 2. Check cache for FAQ
  if (intent === 'faq') {
    const cached = await checkCache(query);
    if (cached) {
      return { ...cached, sessionId: sid, fromCache: true };
    }
  }

  // 3. Get/create session for context memory
  let session;
  try {
    session = await getOrCreateSession(sid, userId);

    // Add user message to session
    session.messages.push({ role: 'user', text: query, intent: subIntent, language });
    session.context.detectedLanguage = language;
    session.context.lastIntent = subIntent;
  } catch {
    // DB might not be connected — proceed without session
    session = { messages: [], context: {} };
  }

  // 4. Build prompt with context
  const conversationContext = buildContextWindow(session);
  const contextPrefix = misinformationContext || '';

  // Fetch election data from database
  const electionDataContext = await getElectionDataContext();

  let enhancedPrompt = '';

  // Inject election data first so the AI always has access
  if (electionDataContext) {
    enhancedPrompt += electionDataContext;
  }

  if (conversationContext) {
    enhancedPrompt += `[Previous conversation context:\n${conversationContext}]\n\n`;
  }
  if (contextPrefix) {
    enhancedPrompt += contextPrefix;
  }

  // Add intent-specific guidance
  if (intent === 'workflow') {
    enhancedPrompt += `[The user appears to be asking about a ${subIntent.replace(/_/g, ' ')} process. Provide clear step-by-step guidance.]\n\n`;
  } else if (intent === 'eligibility') {
    enhancedPrompt += `[The user is asking about eligibility criteria. Provide official criteria from the Election Commission.]\n\n`;
  } else if (intent === 'location') {
    enhancedPrompt += `[The user is asking about polling locations. If you have location context, use it. Otherwise, guide them to check the official EC portal.]\n\n`;
  }

  enhancedPrompt += `User Query: ${query}`;

  // 5. Call Gemini
  const model = getGenAI().getGenerativeModel({
    model: 'gemini-2.5-flash',
    systemInstruction: SYSTEM_PROMPT,
  });

  const result = await model.generateContent(enhancedPrompt);
  const responseText = result.response.text();

  // 6. Store bot response in session
  try {
    if (session._id) {
      session.messages.push({ role: 'bot', text: responseText, intent: subIntent, language });
      await session.save();
    }
  } catch {
    // non-critical
  }

  // 7. Cache FAQ responses
  const responseObj = {
    response: responseText,
    intent,
    subIntent,
    language,
    sessionId: sid,
  };

  await cacheResponse(query, responseObj, intent);

  return responseObj;
};

/**
 * Get chat history for a user.
 */
export const getChatHistory = async (userId, limit = 50) => {
  const sessions = await ChatSession.find({ userId, isActive: true })
    .sort({ updatedAt: -1 })
    .limit(5)
    .lean();

  return sessions.flatMap(s =>
    s.messages.slice(-limit).map(m => ({
      ...m,
      sessionId: s.sessionId,
    }))
  );
};
