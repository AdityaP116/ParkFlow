const crypto = require('crypto');
const bcrypt = require('bcrypt');
const prisma = require('../config/db');
const { getEnv } = require('../config/env');

/**
 * Generates a numeric OTP of configured length.
 */
function generateOtp() {
  const { OTP_LENGTH } = getEnv();
  const max = Math.pow(10, OTP_LENGTH);
  const raw = crypto.randomInt(0, max);
  return raw.toString().padStart(OTP_LENGTH, '0');
}

/**
 * Creates and stores a hashed OTP for a user.
 * Invalidates any previous unused OTPs for that user.
 * Returns the plaintext OTP (to send via SMS/display in dev).
 */
async function createOtp(userId) {
  const { OTP_TTL_SECONDS } = getEnv();
  const otp = generateOtp();
  const codeHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(Date.now() + OTP_TTL_SECONDS * 1000);

  // Invalidate old OTPs
  await prisma.otpCode.updateMany({
    where: { userId, used: false },
    data: { used: true },
  });

  await prisma.otpCode.create({ data: { userId, codeHash, expiresAt } });

  return otp; // In production, send via SMS — do NOT return in API response
}

/**
 * Verifies an OTP for a user.
 * Returns true if valid, false otherwise. Marks code as used on success.
 */
async function verifyOtp(userId, submittedCode) {
  const record = await prisma.otpCode.findFirst({
    where: {
      userId,
      used: false,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) return false;

  const match = await bcrypt.compare(submittedCode, record.codeHash);
  if (!match) return false;

  await prisma.otpCode.update({ where: { id: record.id }, data: { used: true } });
  return true;
}

module.exports = { generateOtp, createOtp, verifyOtp };
