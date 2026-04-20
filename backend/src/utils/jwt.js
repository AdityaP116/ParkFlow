const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getEnv } = require('../config/env');
const { sha256 } = require('./encryption');
const prisma = require('../config/db');

/**
 * Issues a short-lived access token.
 */
function signAccessToken(payload) {
  const { JWT_ACCESS_SECRET, JWT_ACCESS_EXPIRES_IN } = getEnv();
  return jwt.sign(payload, JWT_ACCESS_SECRET, { expiresIn: JWT_ACCESS_EXPIRES_IN });
}

/**
 * Issues a long-lived refresh token and persists its hash to the DB.
 */
async function signRefreshToken(userId) {
  const { JWT_REFRESH_SECRET, JWT_REFRESH_EXPIRES_IN } = getEnv();
  const raw = crypto.randomBytes(64).toString('hex');
  const token = jwt.sign({ sub: userId, jti: raw }, JWT_REFRESH_SECRET, {
    expiresIn: JWT_REFRESH_EXPIRES_IN,
  });
  const tokenHash = sha256(token);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt } });
  return token;
}

/**
 * Verifies an access token. Throws on invalid/expired.
 */
function verifyAccessToken(token) {
  const { JWT_ACCESS_SECRET } = getEnv();
  return jwt.verify(token, JWT_ACCESS_SECRET);
}

/**
 * Verifies a refresh token and checks DB record.
 * Returns the stored DB record if valid.
 */
async function verifyRefreshToken(token) {
  const { JWT_REFRESH_SECRET } = getEnv();
  const payload = jwt.verify(token, JWT_REFRESH_SECRET);
  const tokenHash = sha256(token);
  const stored = await prisma.refreshToken.findUnique({ where: { tokenHash } });
  if (!stored || stored.revoked || stored.expiresAt < new Date()) {
    throw new Error('Refresh token invalid or revoked');
  }
  return { payload, stored };
}

/**
 * Revokes a single refresh token.
 */
async function revokeRefreshToken(token) {
  const tokenHash = sha256(token);
  await prisma.refreshToken.updateMany({
    where: { tokenHash },
    data: { revoked: true },
  });
}

/**
 * Revokes all refresh tokens for a user (logout all devices).
 */
async function revokeAllRefreshTokens(userId) {
  await prisma.refreshToken.updateMany({
    where: { userId, revoked: false },
    data: { revoked: true },
  });
}

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  revokeRefreshToken,
  revokeAllRefreshTokens,
};
