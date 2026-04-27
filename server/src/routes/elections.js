import { Router } from 'express';
import Election from '../models/Election.js';

const router = Router();

// GET /api/elections — public endpoint for fetching active elections
router.get('/', async (req, res, next) => {
  try {
    const elections = await Election.find({ isActive: true }).sort({ electionDay: 1 }).lean();
    res.json({ elections });
  } catch (err) { next(err); }
});

// GET /api/elections/:id — public endpoint for a single election
router.get('/:id', async (req, res, next) => {
  try {
    const election = await Election.findById(req.params.id).lean();
    if (!election) return res.status(404).json({ error: 'Election not found.' });
    res.json({ election });
  } catch (err) { next(err); }
});

export default router;
