import { Router } from 'express';
import { registerUser, loginUser, updateProfile, validatePasswordStrength } from '../services/authService.js';
import { authenticate, refreshTokens } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = Router();

// POST /api/auth/register
router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const { name, email, password, phone, state, constituency, preferredLanguage } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    // Validate password strength early for better UX
    const passwordErrors = validatePasswordStrength(password);
    if (passwordErrors.length > 0) {
      return res.status(400).json({ error: passwordErrors.join(' '), details: passwordErrors });
    }

    const { user, accessToken, refreshToken } = await registerUser({
      name, email, password, role: 'voter', phone, state, constituency, preferredLanguage,
    });

    res.status(201).json({ user, token: accessToken, refreshToken });
  } catch (err) { next(err); }
});

// POST /api/auth/login
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const { user, accessToken, refreshToken } = await loginUser(email, password);
    res.json({ user, token: accessToken, refreshToken });
  } catch (err) { next(err); }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token is required.' });
    }
    const tokens = await refreshTokens(refreshToken);
    res.json({ token: tokens.accessToken, refreshToken: tokens.refreshToken });
  } catch (err) { next(err); }
});

// GET /api/auth/me
router.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res, next) => {
  try {
    const user = await updateProfile(req.userId, req.body);
    res.json({ user });
  } catch (err) { next(err); }
});

export default router;
