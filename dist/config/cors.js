"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.corsOptions = exports.allowedOrigins = void 0;
exports.buildAllowedOrigins = buildAllowedOrigins;
const logger_1 = __importDefault(require("../utils/logger"));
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
const clean = (origin) => origin.trim().replace(/^['"]|['"]$/g, '').replace(/\/+$/, '').toLowerCase();
/**
 * CORS_ORIGIN: optional comma-separated list of extra origins, added to the
 * defaults (e.g. a Vercel preview URL). Exact matches only: no wildcards,
 * because requests carry credentials.
 */
function buildAllowedOrigins(extra = process.env.CORS_ORIGIN) {
    const fromEnv = (extra ?? '').split(',').map(clean).filter(Boolean);
    return new Set([...DEFAULT_ORIGINS, ...fromEnv].map(clean));
}
exports.allowedOrigins = buildAllowedOrigins();
exports.corsOptions = {
    origin(origin, callback) {
        // No Origin header: same-origin, curl/Postman, server-to-server.
        if (!origin || exports.allowedOrigins.has(clean(origin)))
            return callback(null, true);
        logger_1.default.warn(`CORS blocked request from origin: ${origin}`);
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
//# sourceMappingURL=cors.js.map