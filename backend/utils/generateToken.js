/**
 * JWT Token Generation & Verification Utility
 * Owner: ROLE 3 — ASHWANTH (252U1R7072)
 *
 * Generates and verifies signed JSON Web Tokens for authenticated users.
 */

const jwt = require('jsonwebtoken');

/**
 * Retrieve the JWT secret from environment variables.
 * Throws an explicit error if JWT_SECRET is not set.
 *
 * @returns {string} JWT signing secret
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || !secret.trim()) {
    throw new Error('JWT_SECRET is not configured in environment variables.');
  }
  return secret;
}

/**
 * Generate a signed JWT token for a user.
 *
 * @param {object} user - User document or plain object with _id and role
 * @returns {string} Signed JWT string
 */
function generateToken(user) {
  const payload = {
    id: user._id.toString(),
    role: user.role
  };

  const expiresIn = process.env.JWT_EXPIRES_IN || '1d';

  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

/**
 * Verify a JWT string and return its decoded payload.
 *
 * @param {string} token - Raw JWT token
 * @returns {object} Decoded JWT payload
 */
function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

module.exports = {
  generateToken,
  verifyToken
};
