const express = require('express');
const { createAuthLimiter } = require('../../config/rateLimiter');
const { validate } = require('../../middleware/validate');
const { authenticate } = require('../../middleware/auth');
const {
  registerSchema,
  verifyOtpSchema,
  loginSchema,
  refreshSchema,
} = require('../validators');
const {
  register,
  verifyOtpHandler,
  login,
  refresh,
  logout,
  logoutAll,
} = require('./auth.controller');

const router = express.Router();
const authLimiter = createAuthLimiter();

// Public routes — strict rate limiting
router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/verify-otp', authLimiter, validate(verifyOtpSchema), verifyOtpHandler);
router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh', authLimiter, validate(refreshSchema), refresh);

// Semi-protected — logout doesn't require verified token (token may be compromised)
router.post('/logout', validate(refreshSchema), logout);

// Protected — revoke all tokens for this user
router.post('/logout-all', authenticate, logoutAll);

module.exports = router;
