const { verifyAccessToken } = require('../utils/jwt');
const { unauthorized } = require('../utils/response');
const prisma = require('../config/db');

/**
 * Authenticates requests via Bearer JWT.
 * Attaches req.user = { id, isVerified } on success.
 */
async function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return unauthorized(res, 'Missing or malformed Authorization header');
  }

  const token = authHeader.slice(7);
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return unauthorized(res, 'Invalid or expired access token');
  }

  // Verify user still exists in DB
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, isVerified: true },
  });

  if (!user) return unauthorized(res, 'User not found');
  if (!user.isVerified) return unauthorized(res, 'Phone number not verified');

  req.user = user;
  next();
}

/**
 * Ensures the authenticated user is accessing their own resource.
 * Usage: attach after `authenticate`, check req.params.userId === req.user.id
 */
function ownResourceOnly(paramName = 'userId') {
  return (req, res, next) => {
    if (req.params[paramName] && req.params[paramName] !== req.user.id) {
      return unauthorized(res, 'Access denied');
    }
    next();
  };
}

module.exports = { authenticate, ownResourceOnly };
