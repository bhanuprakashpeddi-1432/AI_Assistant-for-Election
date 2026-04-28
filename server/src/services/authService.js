import User from '../models/User.js';
import logger from '../config/logger.js';
import { generateTokenPair } from '../middleware/auth.js';

/**
 * Password strength validation.
 * Requires: 8+ chars, uppercase, lowercase, number, special character.
 */
export const validatePasswordStrength = (password) => {
  const errors = [];
  if (password.length < 8) errors.push('Password must be at least 8 characters.');
  if (!/[A-Z]/.test(password)) errors.push('Password must contain at least one uppercase letter.');
  if (!/[a-z]/.test(password)) errors.push('Password must contain at least one lowercase letter.');
  if (!/[0-9]/.test(password)) errors.push('Password must contain at least one number.');
  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('Password must contain at least one special character.');
  }
  return errors;
};

/**
 * Register a new user.
 */
export const registerUser = async ({ name, email, password, role, phone, state, constituency, preferredLanguage }) => {
  // Validate password strength
  const passwordErrors = validatePasswordStrength(password);
  if (passwordErrors.length > 0) {
    const error = new Error(passwordErrors.join(' '));
    error.status = 400;
    throw error;
  }

  // Check duplicate
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) {
    const error = new Error('An account with this email already exists.');
    error.status = 409;
    throw error;
  }

  // Only admins can create admin accounts (handled at route level)
  const user = await User.create({
    name,
    email,
    passwordHash: password, // pre-save hook hashes it
    role: role || 'voter',
    phone,
    state,
    constituency,
    preferredLanguage,
  });

  const { accessToken, refreshToken } = generateTokenPair(user._id, user.role);
  logger.info(`New user registered: ${email} (${user.role})`);

  return { user, accessToken, refreshToken };
};

/**
 * Login with email/password.
 */
export const loginUser = async (email, password) => {
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
  if (!user) {
    const error = new Error('Invalid email or password.');
    error.status = 401;
    throw error;
  }

  if (!user.isActive) {
    const error = new Error('Account is disabled. Contact support.');
    error.status = 403;
    throw error;
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    const error = new Error('Invalid email or password.');
    error.status = 401;
    throw error;
  }

  // Update last login
  user.lastLogin = new Date();
  await user.save();

  const { accessToken, refreshToken } = generateTokenPair(user._id, user.role);
  logger.info(`User logged in: ${email}`);

  return { user, accessToken, refreshToken };
};

/**
 * Update user profile (non-sensitive fields).
 */
export const updateProfile = async (userId, updates) => {
  const allowed = ['name', 'phone', 'state', 'constituency', 'preferredLanguage'];
  const sanitized = {};
  for (const key of allowed) {
    if (updates[key] !== undefined) sanitized[key] = updates[key];
  }

  const user = await User.findByIdAndUpdate(userId, sanitized, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    const error = new Error('User not found.');
    error.status = 404;
    throw error;
  }

  return user;
};
