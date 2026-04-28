import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '../../');

// Load .env
dotenv.config({ path: path.join(rootDir, '.env') });

// Load and override with .env.local if it exists
const localEnvPath = path.join(rootDir, '.env.local');
if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath, override: true });
}

/**
 * Environment Validation
 * Enforces required environment variables are present.
 * The application will NOT start without these.
 */
const REQUIRED_ENV_VARS = ['JWT_SECRET', 'GEMINI_API_KEY', 'MONGODB_URI'];

const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key] || process.env[key].startsWith('your_'));

if (missing.length > 0) {
  console.error(`\n[env] ❌ FATAL: Missing required environment variables:\n  → ${missing.join('\n  → ')}\n`);
  console.error('[env] Copy .env.example to .env.local and fill in real values.\n');
  process.exit(1);
}

// Validate JWT_SECRET strength (min 32 characters in production)
if (process.env.NODE_ENV === 'production' && process.env.JWT_SECRET.length < 32) {
  console.error('[env] ❌ FATAL: JWT_SECRET must be at least 32 characters in production.');
  process.exit(1);
}

// NEVER log secrets — only log that they are configured
console.log('[env] ✓ All required environment variables are set.');
