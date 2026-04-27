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
  console.log('[env] Loaded .env.local overrides');
}

// Startup diagnostic
const keyPreview = process.env.GEMINI_API_KEY
  ? `${process.env.GEMINI_API_KEY.slice(0, 8)}...${process.env.GEMINI_API_KEY.slice(-4)}`
  : 'NOT SET';
console.log(`[env] GEMINI_API_KEY = ${keyPreview}`);

