/**
 * Standardized response helpers — keeps API shape consistent.
 */

function success(res, data = null, statusCode = 200, meta = {}) {
  const body = { success: true };
  if (data !== null) body.data = data;
  if (Object.keys(meta).length) body.meta = meta;
  return res.status(statusCode).json(body);
}

function created(res, data) {
  return success(res, data, 201);
}

function noContent(res) {
  return res.status(204).end();
}

function error(res, message, statusCode = 400, details = null) {
  const body = { success: false, error: message };
  if (details) body.details = details;
  return res.status(statusCode).json(body);
}

function unauthorized(res, message = 'Unauthorized') {
  return error(res, message, 401);
}

function forbidden(res, message = 'Forbidden') {
  return error(res, message, 403);
}

function notFound(res, message = 'Resource not found') {
  return error(res, message, 404);
}

function conflict(res, message = 'Conflict') {
  return error(res, message, 409);
}

function validationError(res, details) {
  return error(res, 'Validation failed', 422, details);
}

function serverError(res, message = 'Internal server error') {
  return error(res, message, 500);
}

module.exports = {
  success,
  created,
  noContent,
  error,
  unauthorized,
  forbidden,
  notFound,
  conflict,
  validationError,
  serverError,
};
