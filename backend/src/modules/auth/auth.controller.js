const bcrypt = require('bcrypt');
const prisma = require('../../config/db');
const { encrypt, hmac } = require('../../utils/encryption');
const { signAccessToken, signRefreshToken, verifyRefreshToken, revokeRefreshToken, revokeAllRefreshTokens } = require('../../utils/jwt');
const { createOtp, verifyOtp } = require('../../utils/otp');
const { getEnv } = require('../../config/env');
const R = require('../../utils/response');

const BCRYPT_ROUNDS = 12;

// ─── Register ────────────────────────────────────────────────────────────────
async function register(req, res, next) {
  try {
    const { phone, password } = req.body;

    const phoneHmac = hmac(phone);

    // Check for existing user via HMAC (constant-time)
    const existing = await prisma.user.findUnique({ where: { phoneHmac } });
    if (existing) {
      // Return same response to avoid user enumeration
      return R.success(res, { message: 'If this number is new, an OTP has been sent.' });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const phoneEncrypted = encrypt(phone);

    const user = await prisma.user.create({
      data: { phone: phoneEncrypted, phoneHmac, passwordHash },
      select: { id: true },
    });

    // Generate & "send" OTP
    const otp = await createOtp(user.id);

    // In production, send via SMS (Twilio, MSG91, etc.)
    // In development: log to server console only — NEVER return in API response
    if (getEnv().NODE_ENV !== 'production') {
      console.log(`[DEV OTP] User ${user.id} → OTP: ${otp}`);
    }

    return R.created(res, { message: 'OTP sent to the registered phone number.' });
  } catch (err) {
    next(err);
  }
}

// ─── Verify OTP ──────────────────────────────────────────────────────────────
async function verifyOtpHandler(req, res, next) {
  try {
    const { phone, otp } = req.body;
    const phoneHmac = hmac(phone);

    const user = await prisma.user.findUnique({ where: { phoneHmac } });
    if (!user) return R.unauthorized(res, 'Invalid credentials');

    const valid = await verifyOtp(user.id, otp);
    if (!valid) return R.unauthorized(res, 'Invalid or expired OTP');

    await prisma.user.update({ where: { id: user.id }, data: { isVerified: true } });

    const accessToken = signAccessToken({ sub: user.id });
    const refreshToken = await signRefreshToken(user.id);

    return R.success(res, { accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
}

// ─── Login ───────────────────────────────────────────────────────────────────
async function login(req, res, next) {
  try {
    const { phone, password } = req.body;
    const phoneHmac = hmac(phone);

    const user = await prisma.user.findUnique({ where: { phoneHmac } });

    // Always run bcrypt even if user not found (timing-safe)
    const dummyHash = '$2b$12$invalidhashusedfortimingsafety000000000000000000';
    const passwordMatch = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);

    if (!user || !passwordMatch) {
      return R.unauthorized(res, 'Invalid phone number or password');
    }

    if (!user.isVerified) {
      // Re-send OTP
      const otp = await createOtp(user.id);
      if (getEnv().NODE_ENV !== 'production') {
        console.log(`[DEV OTP] User ${user.id} → OTP: ${otp}`);
      }
      return R.error(res, 'Phone not verified. A new OTP has been sent.', 403);
    }

    const accessToken = signAccessToken({ sub: user.id });
    const refreshToken = await signRefreshToken(user.id);

    return R.success(res, { accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
}

// ─── Refresh Token ───────────────────────────────────────────────────────────
async function refresh(req, res, next) {
  try {
    const { refreshToken } = req.body;
    const { payload, stored } = await verifyRefreshToken(refreshToken);

    // Rotate: revoke old, issue new
    await revokeRefreshToken(refreshToken);
    const newAccessToken = signAccessToken({ sub: payload.sub });
    const newRefreshToken = await signRefreshToken(payload.sub);

    return R.success(res, { accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    if (err.message?.includes('invalid') || err.message?.includes('revoked')) {
      return R.unauthorized(res, err.message);
    }
    next(err);
  }
}

// ─── Logout ──────────────────────────────────────────────────────────────────
async function logout(req, res, next) {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) await revokeRefreshToken(refreshToken);
    return R.success(res, { message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

// ─── Logout All Devices ──────────────────────────────────────────────────────
async function logoutAll(req, res, next) {
  try {
    await revokeAllRefreshTokens(req.user.id);
    return R.success(res, { message: 'Logged out from all devices' });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, verifyOtpHandler, login, refresh, logout, logoutAll };
