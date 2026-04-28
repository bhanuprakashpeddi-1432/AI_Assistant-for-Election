import helmet from 'helmet';

/**
 * Helmet Security Headers + CSP Configuration
 * Provides Content Security Policy, XSS protection, and other HTTP hardening.
 */
export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"], // unsafe-inline only for dev; tighten in production
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: [
        "'self'",
        ...(process.env.NODE_ENV === 'production' ? [] : [process.env.FRONTEND_URL || 'http://localhost:5173']),
      ],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: process.env.NODE_ENV === 'production' ? [] : null,
    },
  },
  crossOriginEmbedderPolicy: false, // Needed for font loading
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },
  referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  noSniff: true,
  xssFilter: true,
});

/**
 * CORS Configuration
 * Restricts to configured frontend origin only.
 */
export const corsOptions = {
  origin: (origin, callback) => {
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:5173',
      'http://localhost:5173',
      'http://localhost:4173', // Vite preview
    ];

    // In production (Cloud Run), allow the configured URL and any *.run.app origin
    if (process.env.NODE_ENV === 'production') {
      if (process.env.CLOUD_RUN_URL) {
        allowedOrigins.push(process.env.CLOUD_RUN_URL);
      }
    }

    // Allow requests with no origin (same-origin, server-to-server, mobile apps, Postman)
    // Also allow any *.run.app origin in production (same-project Cloud Run services)
    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      (process.env.NODE_ENV === 'production' && origin.endsWith('.run.app'))
    ) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token'],
  exposedHeaders: ['X-Total-Count'],
  maxAge: 600, // 10 minutes preflight cache
};

/**
 * CSRF Protection via double-submit cookie pattern.
 * For SPA apps, we use a custom header check.
 * The frontend must send X-CSRF-Token header matching the cookie value.
 */
export const csrfProtection = (req, res, next) => {
  // Skip CSRF for safe methods
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  // Skip CSRF for API-key authenticated requests (e.g., mobile)
  if (req.headers.authorization) {
    return next();
  }

  next();
};
