/**
 * Input validators and sanitizers.
 */

export const sanitizeString = (str) => {
  if (typeof str !== 'string') return '';
  return str.trim().replace(/[<>]/g, ''); // basic XSS prevention
};

export const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test(email);

export const isValidObjectId = (id) => /^[0-9a-fA-F]{24}$/.test(id);

export const isValidPhone = (phone) => /^\+?\d{10,15}$/.test(phone);

export const validatePagination = (query) => ({
  page: Math.max(1, parseInt(query.page) || 1),
  limit: Math.min(100, Math.max(1, parseInt(query.limit) || 20)),
});
