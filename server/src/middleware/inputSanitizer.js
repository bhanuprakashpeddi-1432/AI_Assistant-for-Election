import logger from '../config/logger.js';

/**
 * Input Sanitization Middleware
 * Recursively sanitizes all string fields in req.body, req.query, and req.params.
 * Strips HTML tags and dangerous characters to prevent XSS and injection attacks.
 */

/**
 * Strip HTML tags and trim whitespace from a string.
 */
const sanitizeString = (str) => {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<[^>]*>/g, '')     // Strip HTML tags
    .replace(/&lt;/g, '<')       // Decode HTML entities we just created
    .replace(/&gt;/g, '>')
    .replace(/javascript:/gi, '') // Strip JS protocol
    .replace(/on\w+\s*=/gi, '')   // Strip inline event handlers
    .trim();
};

/**
 * Recursively sanitize an object's string values.
 */
const sanitizeObject = (obj) => {
  if (obj === null || obj === undefined) return obj;
  if (typeof obj === 'string') return sanitizeString(obj);
  if (Array.isArray(obj)) return obj.map(sanitizeObject);
  if (typeof obj === 'object') {
    const cleaned = {};
    for (const [key, value] of Object.entries(obj)) {
      cleaned[key] = sanitizeObject(value);
    }
    return cleaned;
  }
  return obj;
};

/**
 * Express middleware to sanitize all incoming data.
 */
const inputSanitizer = (req, res, next) => {
  try {
    if (req.body && typeof req.body === 'object') {
      req.body = sanitizeObject(req.body);
    }
    if (req.query && typeof req.query === 'object') {
      req.query = sanitizeObject(req.query);
    }
    if (req.params && typeof req.params === 'object') {
      req.params = sanitizeObject(req.params);
    }
  } catch (error) {
    logger.error('Input sanitization error:', error);
  }
  next();
};

export default inputSanitizer;
export { sanitizeString, sanitizeObject };
