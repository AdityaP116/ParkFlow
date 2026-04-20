const rateLimit = require('express-rate-limit');
const { getEnv } = require('./env');

function createAuthLimiter() {
  const env = getEnv();
  return rateLimit({
    windowMs: env.RATE_LIMIT_AUTH_WINDOW_MS,
    max: env.RATE_LIMIT_AUTH_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'Too many requests. Please try again later.',
    },
    skipSuccessfulRequests: false,
  });
}

function createGlobalLimiter() {
  const env = getEnv();
  return rateLimit({
    windowMs: env.RATE_LIMIT_GLOBAL_WINDOW_MS,
    max: env.RATE_LIMIT_GLOBAL_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'Too many requests. Please try again later.',
    },
  });
}

module.exports = { createAuthLimiter, createGlobalLimiter };
