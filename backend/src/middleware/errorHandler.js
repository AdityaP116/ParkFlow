const { serverError } = require('../utils/response');

/**
 * Global error handler — always last middleware in Express.
 * Catches any unhandled errors and returns a safe response.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Prisma unique constraint violation
  if (err.code === 'P2002') {
    const field = err.meta?.target?.join(', ') || 'field';
    return res.status(409).json({
      success: false,
      error: `A record with this ${field} already exists`,
    });
  }

  // Prisma record not found
  if (err.code === 'P2025') {
    return res.status(404).json({ success: false, error: 'Resource not found' });
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, error: 'Invalid or expired token' });
  }

  // Log full error in non-production environments
  if (process.env.NODE_ENV !== 'production') {
    console.error('[ERROR]', err);
  } else {
    // In production, log only what's necessary (no stack traces to client)
    console.error('[ERROR]', err.message);
  }

  return serverError(res);
}

/**
 * 404 not found handler — for unmatched routes.
 */
function notFoundHandler(req, res) {
  return res.status(404).json({ success: false, error: `Route ${req.method} ${req.path} not found` });
}

module.exports = { errorHandler, notFoundHandler };
