/**
 * Centralized Request Validation Middleware
 * Owner: ROLE 5 — PRADEEP (252U1R7083)
 *
 * Wraps validator functions and MongoDB ObjectId parameter checks into reusable Express middleware.
 */

const { isValidObjectId } = require('../validators/patientValidator');

/**
 * Create an Express middleware that validates req.body using a validator function.
 *
 * @param {Function} validatorFn - Function accepting req.body and returning { errors, statusCode? }
 * @returns {Function} Express middleware
 */
function validateRequest(validatorFn) {
  return (req, res, next) => {
    const result = validatorFn(req.body);
    if (result && Array.isArray(result.errors) && result.errors.length > 0) {
      const statusCode = result.statusCode || 400;
      return res.status(statusCode).json({
        success: false,
        message: result.errors[0].message || 'Validation failed',
        errors: result.errors
      });
    }
    return next();
  };
}

/**
 * Validate that a route parameter is a properly formatted 24-character hex MongoDB ObjectId.
 *
 * @param {string} [paramName='id'] - Route parameter name to inspect
 * @returns {Function} Express middleware
 */
function validateObjectIdParam(paramName = 'id') {
  return (req, res, next) => {
    const value = req.params[paramName];
    if (!isValidObjectId(value)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ${paramName}: must be a valid 24-character MongoDB ObjectId`
      });
    }
    return next();
  };
}

module.exports = {
  validateRequest,
  validateObjectIdParam
};
