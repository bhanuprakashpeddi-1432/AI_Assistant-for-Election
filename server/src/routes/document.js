import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { upload, saveDocument, getUserDocuments } from '../services/documentService.js';

const router = Router();

// POST /api/documents/upload
router.post('/upload', authenticate, upload.single('document'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
    const { type, workflowStepId } = req.body;
    if (!type) return res.status(400).json({ error: 'Document type is required.' });
    const doc = await saveDocument({ userId: req.userId, workflowStepId, type, file: req.file });
    res.status(201).json({ document: doc });
  } catch (err) { next(err); }
});

// GET /api/documents
router.get('/', authenticate, async (req, res, next) => {
  try {
    const documents = await getUserDocuments(req.userId);
    res.json({ documents });
  } catch (err) { next(err); }
});

export default router;
