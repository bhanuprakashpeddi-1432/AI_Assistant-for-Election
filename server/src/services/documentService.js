/**
 * @fileoverview Document upload and management service.
 *
 * Handles file uploads via Multer, optional Google Cloud Storage persistence,
 * document metadata storage in MongoDB, and admin verification workflows.
 *
 * @module services/documentService
 */
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import Document from '../models/Document.js';
import logger from '../config/logger.js';
import { Storage } from '@google-cloud/storage';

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

// Initialize Google Cloud Storage
const gcs = new Storage();
const bucketName = process.env.GCS_BUCKET_NAME; // E.g., 'election-assistant-docs'

export const saveDocument = async ({ userId, workflowStepId, type, file }) => {
  let filePath = file.path;

  // Upload to GCS if configured
  if (bucketName) {
    try {
      const destFileName = `documents/${userId}/${path.basename(file.path)}`;
      await gcs.bucket(bucketName).upload(file.path, {
        destination: destFileName,
        metadata: {
          contentType: file.mimetype,
        },
      });
      filePath = `https://storage.googleapis.com/${bucketName}/${destFileName}`;
      
      // Optionally delete local file after upload
      fs.unlink(file.path, (err) => {
        if (err) logger.warn(`Failed to delete local file after GCS upload: ${file.path}`);
      });
    } catch (error) {
      logger.error(`GCS Upload Failed: ${error.message}`);
      // Fallback to local path if GCS fails
    }
  } else {
    // Normalize path for local serving
    filePath = filePath.replace(/\\/g, '/');
  }

  return Document.create({ 
    userId, 
    workflowStepId, 
    type, 
    originalName: file.originalname, 
    filePath: filePath, 
    mimeType: file.mimetype, 
    fileSize: file.size 
  });
};

export const getUserDocuments = async (userId) => Document.find({ userId }).sort({ createdAt: -1 }).lean();

export const verifyDocument = async (documentId, adminId, { status, rejectionReason }) => {
  const doc = await Document.findByIdAndUpdate(documentId, { status, verifiedBy: adminId, verifiedAt: new Date(), ...(status === 'rejected' && rejectionReason ? { rejectionReason } : {}) }, { new: true });
  if (!doc) { const e = new Error('Document not found.'); e.status = 404; throw e; }
  logger.info(`Document ${documentId} ${status} by admin ${adminId}`);
  return doc;
};
