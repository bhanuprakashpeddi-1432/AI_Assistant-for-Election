import logger from '../config/logger.js';

/**
 * Global error handler — catches unhandled errors and returns clean JSON.
 */
const errorHandler = (err, req, res, _next) => {
  logger.error(`${err.status || 500} - ${err.message}`, {
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    stack: err.stack,
  });

  // Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map(e => e.message);
    return res.status(400).json({ error: 'Validation failed', details: messages });
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    return res.status(409).json({ error: `An account with that ${field} already exists.` });
  }

  // Mongoose cast error (bad ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
  }

  const status = err.status || 500;
  const message = status === 500
    ? 'An internal server error occurred.'
    : err.message;

  res.status(status).json({ error: message });
};

export default errorHandler;
