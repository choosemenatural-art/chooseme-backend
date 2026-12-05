import { CorsOptions } from 'cors';
import logger from '../utils/logger';

/**
 * Browser origins that may call the API. Always allowed, so a missing or
 * incomplete CORS_ORIGIN on the host can never lock out the live sites.
 */
const DEFAULT_ORIGINS = [
  // Production
  'https://choosemenatural.com',
  'https://www.choosemenatural.com',
  'https://chooseme-admin.vercel.app',
  // Local development (storefront / admin)
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
];

/** "https://Example.com/" , " 'https://example.com' " -> "https://example.com" */
const clean = (origin: string) =>
  origin.trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, '').toLowerCase();

/**
 * CORS_ORIGIN: optional comma-separated list of extra origins, added to the
 * defaults (e.g. a Vercel preview URL). Exact matches only: no wildcards,
 * because requests carry credentials.
 */
export function buildAllowedOrigins(extra = process.env.CORS_ORIGIN): Set<string> {
  const fromEnv = (extra ?? '').split(',').map(clean).filter(Boolean);
  return new Set([...DEFAULT_ORIGINS, ...fromEnv].map(clean));
}

export const allowedOrigins = buildAllowedOrigins();

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // No Origin header: same-origin, curl/Postman, server-to-server.
    if (!origin || allowedOrigins.has(clean(origin))) return callback(null, true);
    logger.warn(`CORS blocked request from origin: ${origin}`);
    // false = respond without CORS headers (browser blocks it) instead of
    // throwing, which turned every blocked preflight into a 500.
    callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  optionsSuccessStatus: 204,
  maxAge: 600, // cache preflight for 10 min
};
