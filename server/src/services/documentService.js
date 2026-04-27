import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Document from '../models/Document.js';
import logger from '../config/logger.js';

const UPLOAD_DIR = process.env.UPLOAD_DIR || './uploads';
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const userDir = path.join(UPLOAD_DIR, req.userId?.toString() || 'anon');
    if (!fs.existsSync(userDir)) fs.mkdirSync(userDir, { recursive: true });
    cb(null, userDir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}${path.extname(file.originalname)}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (/\.(jpg|jpeg|png|pdf|webp)$/i.test(path.extname(file.originalname))) cb(null, true);
  else cb(new Error('Only JPG, PNG, PDF, and WebP files are allowed.'), false);
};

export const upload = multer({ storage, fileFilter, limits: { fileSize: 10 * 1024 * 1024 } });

export const saveDocument = async ({ userId, workflowStepId, type, file }) => {
  return Document.create({ userId, workflowStepId, type, originalName: file.originalname, filePath: file.path, mimeType: file.mimetype, fileSize: file.size });
};

export const getUserDocuments = async (userId) => Document.find({ userId }).sort({ createdAt: -1 }).lean();

export const verifyDocument = async (documentId, adminId, { status, rejectionReason }) => {
  const doc = await Document.findByIdAndUpdate(documentId, { status, verifiedBy: adminId, verifiedAt: new Date(), ...(status === 'rejected' && rejectionReason ? { rejectionReason } : {}) }, { new: true });
  if (!doc) { const e = new Error('Document not found.'); e.status = 404; throw e; }
  logger.info(`Document ${documentId} ${status} by admin ${adminId}`);
  return doc;
};
