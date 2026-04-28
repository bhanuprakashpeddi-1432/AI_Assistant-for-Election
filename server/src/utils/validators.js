/**
 * Input validators and sanitizers.
 */

/**
 * Sanitize a string — strip HTML and trim.
 */
export const sanitizeString = (str) => {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/<[^>]*>/g, '').replace(/javascript:/gi, '');
};

/**
 * Validate email format.
 */
export const isValidEmail = (email) => {
  if (typeof email !== 'string') return false;
  return /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
};

/**
 * Validate MongoDB ObjectId format.
 */
export const isValidObjectId = (id) => {
  if (typeof id !== 'string') return false;
  return /^[0-9a-fA-F]{24}$/.test(id);
};

/**
 * Validate phone number (international format).
 */
export const isValidPhone = (phone) => {
  if (typeof phone !== 'string') return false;
  return /^\+?[1-9]\d{9,14}$/.test(phone);
};

/**
 * Sanitize and validate pagination params.
 */
export const validatePagination = (query) => ({
  page: Math.max(1, parseInt(query.page) || 1),
  limit: Math.min(100, Math.max(1, parseInt(query.limit) || 20)),
});

/**
 * Validate password strength.
 * Returns array of error messages (empty = valid).
 */
export const validatePassword = (password) => {
  const errors = [];
  if (typeof password !== 'string') return ['Password is required.'];
  if (password.length < 8) errors.push('At least 8 characters');
  if (!/[A-Z]/.test(password)) errors.push('At least one uppercase letter');
  if (!/[a-z]/.test(password)) errors.push('At least one lowercase letter');
  if (!/[0-9]/.test(password)) errors.push('At least one number');
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) errors.push('At least one special character');
  return errors;
};

/**
 * Rate limit key generator based on authenticated user or IP.
 */
export const rateLimitKeyGenerator = (req) => {
  return req.userId ? `user:${req.userId}` : req.ip;
};
