import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import * as notifService from '../services/notificationService.js';

const router = Router();

// GET /api/notifications
router.get('/', authenticate, async (req, res, next) => {
  try {
    const { page, limit, unreadOnly } = req.query;
    const result = await notifService.getUserNotifications(req.userId, {
      page: parseInt(page) || 1,
      limit: parseInt(limit) || 20,
      unreadOnly: unreadOnly === 'true',
    });
    res.json(result);
  } catch (err) { next(err); }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', authenticate, async (req, res, next) => {
  try {
    const notification = await notifService.markAsRead(req.params.id, req.userId);
    res.json({ notification });
  } catch (err) { next(err); }
});

// PUT /api/notifications/read-all
router.put('/read-all', authenticate, async (req, res, next) => {
  try {
    const result = await notifService.markAllAsRead(req.userId);
    res.json(result);
  } catch (err) { next(err); }
});

export default router;
