import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as wfService from '../services/workflowService.js';

const router = Router();

// GET /api/workflows — list available workflows
router.get('/', authenticate, async (req, res, next) => {
  try {
    const workflows = await wfService.getWorkflows(req.user.role);
    res.json({ workflows });
  } catch (err) { next(err); }
});

// GET /api/workflows/:id — get workflow with steps
router.get('/:id', authenticate, async (req, res, next) => {
  try {
    const workflow = await wfService.getWorkflowWithSteps(req.params.id);
    const progress = await wfService.getUserProgress(req.userId, req.params.id);
    res.json({ workflow, progress });
  } catch (err) { next(err); }
});

// POST /api/workflows/:id/start — start a workflow
router.post('/:id/start', authenticate, async (req, res, next) => {
  try {
    const progress = await wfService.startWorkflow(req.userId, req.params.id);
    res.json({ progress });
  } catch (err) { next(err); }
});

// PUT /api/workflows/:id/progress — advance step
router.put('/:id/progress', authenticate, async (req, res, next) => {
  try {
    const result = await wfService.advanceStep(req.userId, req.params.id, req.body.stepData);
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/workflows/user/all — get all user progress
router.get('/user/all', authenticate, async (req, res, next) => {
  try {
    const progress = await wfService.getAllUserProgress(req.userId);
    res.json({ progress });
  } catch (err) { next(err); }
});

export default router;
