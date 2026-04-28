import { Router } from 'express';
import { processChat, getChatHistory } from '../services/chatService.js';
import { optionalAuth, authenticate } from '../middleware/auth.js';
import misinformationShield from '../middleware/misinformationShield.js';
import { chatLimiter } from '../middleware/rateLimiter.js';
import logger from '../config/logger.js';

const router = Router();

// POST /api/chat — enhanced with AI intent routing + user context
router.post('/', chatLimiter, optionalAuth, misinformationShield, async (req, res, next) => {
  try {
    const { query, sessionId } = req.body;
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required.' });
    }

    if (query.length > 2000) {
      return res.status(400).json({ error: 'Query is too long. Maximum 2000 characters.' });
    }

    const result = await processChat({
      query,
      sessionId,
      userId: req.userId,
      user: req.user,          // Pass full user for context injection
      misinformationContext: req.misinformationContext,
    });

    res.json(result);
  } catch (error) {
    logger.error('Chat error:', error);
    res.status(500).json({ error: 'An error occurred while generating the response.' });
  }
});

// GET /api/chat/history — requires auth
router.get('/history', authenticate, async (req, res, next) => {
  try {
    const history = await getChatHistory(req.userId);
    res.json({ history });
  } catch (err) { next(err); }
});

export default router;
