/**
 * Authentication Middleware
 * Owner: ROLE 3 — ASHWANTH (252U1R7072)
 *
 * Extracts and verifies JWT Bearer tokens, loads the authenticated user,
 * and rejects unauthenticated or invalid-token requests with HTTP 401.
 */

const User = require('../models/User');
const { verifyToken } = require('../utils/generateToken');

/**
 * Protect routes by requiring a valid Bearer JWT in the Authorization header.
 *
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Authentication token is missing.'
      });
    }

    const token = authHeader.split(' ')[1];
    if (!token || !token.trim()) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Authentication token is missing.'
      });
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (jwtErr) {
      const message =
        jwtErr.name === 'TokenExpiredError'
          ? 'Authentication token has expired. Please log in again.'
          : 'Invalid authentication token.';
      return res.status(401).json({
        success: false,
        message
      });
    }

    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Authenticated user no longer exists.'
      });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  protect
};
