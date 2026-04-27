import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import User from '../models/User.js';
import Election from '../models/Election.js';
import UserProgress from '../models/UserProgress.js';
import Notification from '../models/Notification.js';
import Document from '../models/Document.js';
import * as wfService from '../services/workflowService.js';
import { verifyDocument } from '../services/documentService.js';

const router = Router();

// All admin routes require admin role
router.use(authenticate, authorize('admin'));

// GET /api/admin/analytics
router.get('/analytics', async (req, res, next) => {
  try {
    const [totalUsers, totalVoters, totalCandidates, activeElections, completedWorkflows, pendingDocs] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'voter' }),
      User.countDocuments({ role: 'candidate' }),
      Election.countDocuments({ status: 'active' }),
      UserProgress.countDocuments({ status: 'completed' }),
      Document.countDocuments({ status: 'pending' }),
    ]);
    res.json({ totalUsers, totalVoters, totalCandidates, activeElections, completedWorkflows, pendingDocs });
  } catch (err) { next(err); }
});

// POST /api/admin/elections
router.post('/elections', async (req, res, next) => {
  try {
    const election = await Election.create(req.body);
    res.status(201).json({ election });
  } catch (err) { next(err); }
});

// PUT /api/admin/elections/:id
router.put('/elections/:id', async (req, res, next) => {
  try {
    const election = await Election.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!election) return res.status(404).json({ error: 'Election not found.' });
    res.json({ election });
  } catch (err) { next(err); }
});

// GET /api/admin/elections
router.get('/elections', async (req, res, next) => {
  try {
    const elections = await Election.find().sort({ electionDay: -1 });
    res.json({ elections });
  } catch (err) { next(err); }
});

// POST /api/admin/workflows
router.post('/workflows', async (req, res, next) => {
  try {
    const { steps, ...workflowData } = req.body;
    const workflow = await wfService.createWorkflow(workflowData, steps);
    res.status(201).json({ workflow });
  } catch (err) { next(err); }
});

// PUT /api/admin/workflows/:id
router.put('/workflows/:id', async (req, res, next) => {
  try {
    const workflow = await wfService.updateWorkflow(req.params.id, req.body);
    res.json({ workflow });
  } catch (err) { next(err); }
});

// GET /api/admin/users
router.get('/users', async (req, res, next) => {
  try {
    const { page = 1, limit = 50, role } = req.query;
    const filter = role ? { role } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).skip((parseInt(page) - 1) * parseInt(limit)).limit(parseInt(limit));
    const total = await User.countDocuments(filter);
    res.json({ users, total, page: parseInt(page), limit: parseInt(limit) });
  } catch (err) { next(err); }
});

// PUT /api/admin/documents/:id/verify
router.put('/documents/:id/verify', async (req, res, next) => {
  try {
    const doc = await verifyDocument(req.params.id, req.userId, req.body);
    res.json({ document: doc });
  } catch (err) { next(err); }
});

// GET /api/admin/documents/pending
router.get('/documents/pending', async (req, res, next) => {
  try {
    const docs = await Document.find({ status: 'pending' }).populate('userId', 'name email').sort({ createdAt: 1 });
    res.json({ documents: docs });
  } catch (err) { next(err); }
});

export default router;
