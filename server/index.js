import './src/config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import connectDB from './src/config/db.js';
import connectRedis from './src/config/redis.js';
import logger from './src/config/logger.js';
import errorHandler from './src/middleware/errorHandler.js';
import { generalLimiter } from './src/middleware/rateLimiter.js';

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

// ─── Global Middleware ────────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(generalLimiter);

// Request logging
app.use((req, res, next) => {
  logger.debug(`${req.method} ${req.originalUrl}`, { ip: req.ip });
  next();
});

// ─── Routes ───────────────────────────────────────────────────────────
app.get('/api/hello', (req, res) => {
  res.json({ message: 'Election Assistant API is running!', version: '2.0.0' });
});

app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/location', locationRoutes);
app.use('/api/elections', electionRoutes);

// Serve uploaded files (dev only — use S3/CDN in production)
app.use('/uploads', express.static('uploads'));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found.' });
});

// ─── Error Handler ────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Start Server ─────────────────────────────────────────────────────
const startServer = async () => {
  // Connect to MongoDB
  await connectDB();

  // Connect to Redis (optional — app works without it)
  connectRedis();

  app.listen(PORT, () => {
    logger.info(`Server running on http://localhost:${PORT} [${process.env.NODE_ENV || 'development'}]`);
  });
};

startServer().catch(err => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});
