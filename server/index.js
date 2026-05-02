/**
 * @fileoverview Express server entry point for the Election Assistant.
 *
 * Configures middleware (security, CORS, rate-limiting, input sanitisation),
 * mounts API routes, serves the React SPA in production, and integrates
 * Google Cloud Logging for structured observability on Cloud Run.
 *
 * @module index
 */
import './src/config/env.js';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import { securityHeaders, corsOptions, csrfProtection } from './src/middleware/security.js';
import connectDB from './src/config/db.js';
import connectRedis from './src/config/redis.js';
import logger from './src/config/logger.js';
import cloudLog from './src/config/cloudLogging.js';
import errorHandler from './src/middleware/errorHandler.js';
import { generalLimiter } from './src/middleware/rateLimiter.js';
import inputSanitizer from './src/middleware/inputSanitizer.js';

// Routes
import authRoutes from './src/routes/auth.js';
import chatRoutes from './src/routes/chat.js';
import workflowRoutes from './src/routes/workflow.js';
import notificationRoutes from './src/routes/notification.js';
import documentRoutes from './src/routes/document.js';
import adminRoutes from './src/routes/admin.js';
import locationRoutes from './src/routes/location.js';
import electionRoutes from './src/routes/elections.js';

const app = express();
const PORT = process.env.PORT || 5000;

// Trust the first proxy (Google Cloud Run) so rate-limiter gets the correct IP
app.set('trust proxy', 1);
app.disable('x-powered-by'); // Security enhancement

// ─── Global Security Middleware ───────────────────────────────────────
app.use(securityHeaders);                    // Helmet + CSP
app.use(cors(corsOptions));                  // Restricted CORS
app.use(express.json({ limit: '10mb' }));
app.use(inputSanitizer);                     // XSS/injection prevention
app.use(csrfProtection);                     // CSRF protection
app.use(generalLimiter);                     // Rate limiting

// Request logging with Cloud Logging integration
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    cloudLog.httpRequest(req, res, Date.now() - start);
  });
  logger.debug(`${req.method} ${req.originalUrl}`, { ip: req.ip });
  next();
});

// ─── Health Check ─────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', version: '2.0.0', uptime: process.uptime() });
});

// ─── Routes ───────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/elections', electionRoutes);

// Serve uploaded files (dev only — use Cloud Storage in production)
if (process.env.NODE_ENV !== 'production') {
  app.use('/uploads', express.static('uploads'));
}

// ─── Serve React Client in Production (Cloud Run) ─────────────────────
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (process.env.NODE_ENV === 'production') {
  const clientDistPath = path.join(__dirname, 'client', 'dist');

  // Serve static assets with aggressive caching
  app.use(express.static(clientDistPath, {
    maxAge: '1y',
    immutable: true,
    index: false, // Don't auto-serve index.html for '/'
  }));

  // SPA fallback: any non-API route serves index.html
  app.get('*', (req, res) => {
    // Don't serve index.html for API routes — return 404 instead
    if (req.originalUrl.startsWith('/api/')) {
      return res.status(404).json({ error: 'Endpoint not found.' });
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
} else {
  // Dev: 404 handler for all routes
  app.use((req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });
}

// ─── Error Handler ────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Graceful Shutdown ────────────────────────────────────────────────
const gracefulShutdown = (signal) => {
  logger.info(`${signal} received. Shutting down gracefully...`);
  process.exit(0);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection:', reason);
});
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// ─── Start Server ─────────────────────────────────────────────────────
const startServer = async () => {
  // Connect to MongoDB
  await connectDB();

  // Connect to Redis (optional — app works without it)
  connectRedis();

  // Initialise Firebase Admin SDK (for server-side Google Services)
  await import('./src/config/firebaseAdmin.js');

  app.listen(PORT, () => {
    logger.info(`Server running on http://localhost:${PORT} [${process.env.NODE_ENV || 'development'}]`);
  });
};

startServer().catch(err => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});

// Export for testing
export default app;
