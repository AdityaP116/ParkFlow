const crypto = require('crypto');
const { getEnv } = require('../config/env');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96-bit IV for GCM
const TAG_LENGTH = 16; // 128-bit auth tag

/**
 * Encrypts plaintext using AES-256-GCM.
 * Returns a base64-encoded string: iv:ciphertext:authTag
 */
function encrypt(plaintext) {
  const { ENCRYPTION_KEY } = getEnv();
  const key = Buffer.from(ENCRYPTION_KEY, 'hex');
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  // Format: base64(iv):base64(ciphertext):base64(tag)
  return [iv.toString('base64'), encrypted.toString('base64'), tag.toString('base64')].join(':');
}

/**
 * Decrypts a value produced by encrypt().
 */
function decrypt(ciphertext) {
  const { ENCRYPTION_KEY } = getEnv();
  const key = Buffer.from(ENCRYPTION_KEY, 'hex');
  const [ivB64, dataB64, tagB64] = ciphertext.split(':');
  const iv = Buffer.from(ivB64, 'base64');
  const data = Buffer.from(dataB64, 'base64');
  const tag = Buffer.from(tagB64, 'base64');
  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}

/**
 * Generates a deterministic HMAC-SHA256 of a value.
 * Used for indexed lookups on encrypted fields.
 */
function hmac(value) {
  const { HMAC_SECRET } = getEnv();
  return crypto
    .createHmac('sha256', Buffer.from(HMAC_SECRET, 'hex'))
    .update(value.toLowerCase())
    .digest('hex');
}

/**
 * SHA-256 hash of a string (for refresh tokens).
 */
function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

module.exports = { encrypt, decrypt, hmac, sha256 };
