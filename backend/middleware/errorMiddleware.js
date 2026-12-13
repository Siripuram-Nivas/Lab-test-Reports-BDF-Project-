/**
 * Centralized Error Handling & Async Wrapper Middleware
 * Owner: ROLE 5 — PRADEEP (252U1R7083)
 *
 * Handles missing routes (404), malformed JSON, Mongoose validation/cast/duplicate errors,
 * JWT errors, and unexpected runtime failures without exposing sensitive internals.
 */

const { logError } = require('../utils/logger');

/**
 * Custom operational application error carrying an HTTP status code.
 */
class AppError extends Error {
  /**
   * @param {string} message - Client-safe error message
   * @param {number} [statusCode=500] - HTTP status code
   * @param {Array<object>} [errors] - Optional field validation error details
   */
  constructor(message, statusCode = 500, errors = undefined) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.errors = errors;
    this.isOperational = true;
  }
}

/**
 * Wrap an async Express route handler so rejected promises are forwarded to next().
 *
 * @param {Function} fn - Async controller function (req, res, next)
 * @returns {Function} Express middleware
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Handle requests to undefined routes with HTTP 404.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 */
function notFoundHandler(req, res) {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

/**
 * Centralized Express error-handling middleware.
 *
 * @param {Error} err
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
async function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors = err.errors;

  // Handle malformed JSON request bodies from express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON payload in request body';
  } else if (err.name === 'ValidationError') {
    // Mongoose schema validation failure
    statusCode = 400;
    const fieldErrors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message
    }));
    message = fieldErrors.length > 0 ? fieldErrors[0].message : 'Validation error';
    errors = fieldErrors;
  } else if (err.name === 'CastError') {
    // Invalid ObjectId or type cast error in Mongoose
    statusCode = 400;
    message = `Invalid value for ${err.path || 'parameter'}`;
  } else if (err.code === 11000) {
    // MongoDB duplicate unique index error
    statusCode = 409;
    const duplicateFields = Object.keys(err.keyValue || {});
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'field';
    message = `Duplicate value for ${fieldLabel}. Record already exists.`;
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    statusCode = 401;
    message =
      err.name === 'TokenExpiredError'
        ? 'Authentication token has expired.'
        : 'Invalid authentication token.';
  } else if (statusCode >= 500 && !err.isOperational) {
    // Do not leak internal runtime error details or secrets in 500 responses
    message = 'Internal Server Error';
  }

  const logMessage = statusCode >= 500 ? 'Internal Server Error' : err.message || message;

  // Avoid logging internal driver errors, which may contain connection details.
  await logError({
    statusCode,
    method: req.method,
    path: req.originalUrl,
    message: logMessage
  });

  if (process.env.NODE_ENV !== 'test' && statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} -> Internal Server Error`);
  }

  const responsePayload = {
    success: false,
    message
  };

  if (errors && errors.length > 0) {
    responsePayload.errors = errors;
  }

  return res.status(statusCode).json(responsePayload);
}

module.exports = {
  AppError,
  asyncHandler,
  notFoundHandler,
  errorHandler
};
