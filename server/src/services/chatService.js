import { GoogleGenerativeAI } from '@google/generative-ai';
import ChatSession from '../models/ChatSession.js';
import Election from '../models/Election.js';
import UserProgress from '../models/UserProgress.js';
import { classifyIntent, detectLanguage } from './intentClassifier.js';
import { getRedis } from '../config/redis.js';
import logger from '../config/logger.js';
import { randomUUID as uuidv4 } from 'crypto';

let genAI = null;
const getGenAI = () => {
  if (!genAI) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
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
  // Try Redis cache first
  const redis = getRedis();
  if (redis) {
    try {
      const cached = await redis.get('election_context');
      if (cached) return cached;
    } catch { /* cache miss */ }
  }

  try {
    const elections = await Election.find({ isActive: true })
      .select('name type state constituency status registrationDeadline earlyVotingStart electionDay resultsDate metadata')
      .lean();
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

    const context = `[OFFICIAL ELECTION DATA — use this to answer questions about dates, deadlines, and schedules:\n${electionInfo}\n]\n\n`;

    // Cache for 10 minutes
    if (redis) {
      try { await redis.set('election_context', context, 'EX', 600); } catch { /* non-critical */ }
    }

    return context;
  } catch (err) {
    logger.warn('Failed to fetch election data for chat context:', err.message);
    return '';
  }
};

/**
 * Build user-specific context (role, workflow progress, location).
 */
const getUserContext = async (user) => {
  if (!user) return '';

  const parts = [`[User Context:`];
  parts.push(`  Name: ${user.name}`);
  parts.push(`  Role: ${user.role}`);
  if (user.state) parts.push(`  State: ${user.state}`);
  if (user.constituency) parts.push(`  Constituency: ${user.constituency}`);
  if (user.preferredLanguage) parts.push(`  Preferred Language: ${user.preferredLanguage}`);

  // Get workflow progress
  try {
    const progress = await UserProgress.find({ userId: user._id })
      .populate('workflowId', 'name type')
      .populate('currentStepId', 'title order')
      .limit(5)
      .lean();

    if (progress.length > 0) {
      parts.push(`  Active Workflows:`);
      for (const p of progress) {
        const wfName = p.workflowId?.name || 'Unknown';
        const stepTitle = p.currentStepId?.title || 'N/A';
        parts.push(`    - ${wfName}: ${p.status} (current step: ${stepTitle})`);
      }
    }
  } catch { /* non-critical */ }

  parts.push(`]`);
  return parts.join('\n') + '\n\n';
};

/**
 * Get or create a chat session for context memory.
 * Uses findOneAndUpdate for atomic upsert to prevent race conditions.
 */
const getOrCreateSession = async (sessionId, userId) => {
  const session = await ChatSession.findOneAndUpdate(
    { sessionId, isActive: true },
    {
      $setOnInsert: {
        sessionId,
        userId: userId || undefined,
        messages: [],
        context: {},
      },
    },
    { upsert: true, new: true }
  );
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
 * Summarize long conversations to keep context manageable.
 */
const summarizeConversation = async (messages) => {
  if (messages.length < 20) return null;

  try {
    const model = getGenAI().getGenerativeModel({
      model: 'gemini-2.5-flash',
      generationConfig: { maxOutputTokens: 200 },
    });

    const conversation = messages
      .slice(0, -10)
      .map(m => `${m.role}: ${m.text}`)
      .join('\n');

    const result = await model.generateContent(
      `Summarize this election-related conversation in 2-3 sentences for context:\n${conversation}`
    );
    return result.response.text();
  } catch {
    return null;
  }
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
const cacheResponse = async (query, response, category) => {
  const redis = getRedis();
  if (!redis || category !== 'faq') return;

  try {
    const cacheKey = `chat:${query.toLowerCase().trim().slice(0, 100)}`;
    await redis.set(cacheKey, JSON.stringify(response), 'EX', 300);
  } catch {
    // non-critical
  }
};

/**
 * Process a chat message with AI-powered intent routing and context memory.
 */
export const processChat = async ({ query, sessionId, userId, user, misinformationContext }) => {
  // Generate session ID if not provided
  const sid = sessionId || uuidv4();

  // 1. Classify intent with Gemini AI
  const classification = await classifyIntent(query);
  const { intent, category, confidence, language } = classification;

  logger.info(`Chat: intent=${intent}, category=${category}, confidence=${confidence}, lang=${language}, session=${sid}`);

  // 2. Check cache for FAQ
  if (category === 'faq' && confidence > 0.7) {
    const cached = await checkCache(query);
    if (cached) {
      return { ...cached, sessionId: sid, fromCache: true };
    }
  }

  // 3. Get/create session for context memory (atomic operation)
  let session;
  try {
    session = await getOrCreateSession(sid, userId);

    // Add user message to session
    session.messages.push({ role: 'user', text: query, intent, language });
    session.context.detectedLanguage = language;
    session.context.lastIntent = intent;
  } catch {
    // DB might not be connected — proceed without session
    session = { messages: [], context: {} };
  }

  // 4. Build prompt with comprehensive context
  const conversationContext = buildContextWindow(session);
  const contextPrefix = misinformationContext || '';
  const electionDataContext = await getElectionDataContext();
  const userContext = await getUserContext(user);

  // Summarize long conversations
  let summary = '';
  if (session.messages && session.messages.length > 20) {
    const summaryText = await summarizeConversation(session.messages);
    if (summaryText) {
      summary = `[Previous conversation summary: ${summaryText}]\n\n`;
    }
  }

  let enhancedPrompt = '';

  // Inject election data first so the AI always has access
  if (electionDataContext) enhancedPrompt += electionDataContext;
  if (userContext) enhancedPrompt += userContext;
  if (summary) enhancedPrompt += summary;
  if (conversationContext) enhancedPrompt += `[Recent conversation:\n${conversationContext}]\n\n`;
  if (contextPrefix) enhancedPrompt += contextPrefix;

  // Add intent-specific guidance
  const intentGuidance = {
    voter_registration: '[The user is asking about voter registration. Provide clear step-by-step guidance for registering as a voter in India.]\n\n',
    candidate_nomination: '[The user is asking about candidate nomination. Provide official process and requirements.]\n\n',
    eligibility: '[The user is asking about eligibility. Provide official criteria from the Election Commission of India.]\n\n',
    polling_booth: '[The user is asking about polling locations. Guide them to check the official EC portal or use the app\'s booth finder.]\n\n',
    grievance: '[The user has a grievance or complaint. Guide them on how to file a formal complaint with the EC.]\n\n',
    documents: '[The user is asking about required documents. List all accepted identity documents for voting.]\n\n',
  };

  if (intentGuidance[intent]) {
    enhancedPrompt += intentGuidance[intent];
  }

  // Add confidence warning for low-confidence classifications
  if (confidence < 0.6) {
    enhancedPrompt += '[Note: The user\'s intent is unclear. Provide a helpful general response and ask for clarification if needed.]\n\n';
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
      session.messages.push({ role: 'bot', text: responseText, intent, language });
      await session.save();
    }
  } catch {
    // non-critical
  }

  // 7. Cache FAQ responses
  const responseObj = {
    response: responseText,
    intent,
    category,
    confidence,
    language,
    sessionId: sid,
  };

  await cacheResponse(query, responseObj, category);

  return responseObj;
};

/**
 * Get chat history for a user.
 */
export const getChatHistory = async (userId, limit = 50) => {
  const sessions = await ChatSession.find({ userId, isActive: true })
    .sort({ updatedAt: -1 })
    .limit(5)
    .select('sessionId messages updatedAt')
    .lean();

  return sessions.flatMap(s =>
    s.messages.slice(-limit).map(m => ({
      ...m,
      sessionId: s.sessionId,
    }))
  );
};
