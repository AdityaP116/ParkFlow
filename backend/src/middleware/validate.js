const { validationError } = require('../utils/response');

/**
 * Validates req.body against a Zod schema.
 * Returns 422 with field-level errors if validation fails.
 */
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const details = result.error.flatten().fieldErrors;
      return validationError(res, details);
    }
    // Replace body with parsed (typed/coerced) data
    req.body = result.data;
    next();
  };
}

/**
 * Validates req.query against a Zod schema.
 */
function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return validationError(res, result.error.flatten().fieldErrors);
    }
    req.query = result.data;
    next();
  };
}

module.exports = { validate, validateQuery };
