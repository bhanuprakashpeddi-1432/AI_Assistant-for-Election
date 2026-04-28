import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import logger from '../config/logger.js';

/**
 * Get JWT secret — NEVER use a fallback in production.
 * env.js already enforces JWT_SECRET is set before startup.
 */
const getJwtSecret = () => process.env.JWT_SECRET;
const getRefreshSecret = () => `${process.env.JWT_SECRET}_refresh`;

/**
 * JWT Authentication Middleware
 * - Extracts token from Authorization: Bearer <token>
 * - Verifies and attaches user to req.user
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, getJwtSecret());

    const user = await User.findById(decoded.userId).select('-__v');
    if (!user || !user.isActive) {
      return res.status(401).json({ error: 'User not found or account disabled.' });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Session expired. Please log in again.', code: 'TOKEN_EXPIRED' });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ error: 'Invalid authentication token.' });
    }
    logger.error('Auth middleware error:', error);
    return res.status(500).json({ error: 'Authentication error.' });
  }
};

/**
 * Optional authentication — attaches user if token present, but doesn't block.
 * Useful for endpoints like /api/chat that work with or without auth.
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, getJwtSecret());
      const user = await User.findById(decoded.userId);
      if (user && user.isActive) {
        req.user = user;
        req.userId = user._id;
      }
    }
  } catch {
    // silently ignore — user is just unauthenticated
  }
  next();
};

/**
 * Role-based authorization — use after authenticate.
 * @param  {...string} roles – allowed roles ('voter', 'candidate', 'admin')
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission to perform this action.' });
    }
    next();
  };
};

/**
 * Generate access + refresh token pair.
 */
export const generateTokenPair = (userId, role) => {
  const accessToken = jwt.sign(
    { userId, role, type: 'access' },
    getJwtSecret(),
    { expiresIn: process.env.JWT_EXPIRES_IN || '15m' }
  );

  const refreshToken = jwt.sign(
    { userId, role, type: 'refresh' },
    getRefreshSecret(),
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
};

/**
 * Verify a refresh token and return a new token pair.
 */
export const refreshTokens = async (refreshToken) => {
  try {
    const decoded = jwt.verify(refreshToken, getRefreshSecret());

    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.isActive) {
      throw new Error('User not found or disabled');
    }

    return generateTokenPair(user._id, user.role);
  } catch (error) {
    const err = new Error('Invalid or expired refresh token.');
    err.status = 401;
    throw err;
  }
};
