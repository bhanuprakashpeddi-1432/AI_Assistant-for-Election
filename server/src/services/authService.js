import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import logger from '../config/logger.js';

const JWT_SECRET = () => process.env.JWT_SECRET || 'fallback_dev_secret';
const JWT_EXPIRES = () => process.env.JWT_EXPIRES_IN || '7d';

/**
 * Generate a signed JWT for a user.
 */
const generateToken = (userId, role) => {
  return jwt.sign({ userId, role }, JWT_SECRET(), { expiresIn: JWT_EXPIRES() });
};

/**
 * Register a new user.
 */
export const registerUser = async ({ name, email, password, role, phone, state, constituency, preferredLanguage }) => {
  // Check duplicate
  const existing = await User.findOne({ email });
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

  const token = generateToken(user._id, user.role);
  logger.info(`New user registered: ${email} (${user.role})`);

  return { user, token };
};

/**
 * Login with email/password.
 */
export const loginUser = async (email, password) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    const error = new Error('Invalid email or password.');
    error.status = 401;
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

  const token = generateToken(user._id, user.role);
  logger.info(`User logged in: ${email}`);

  return { user, token };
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
