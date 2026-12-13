/**
 * Role-Based Authorization Middleware
 * Owner: ROLE 3 — ASHWANTH (252U1R7072)
 *
 * Enforces Role-Based Access Control (RBAC), including Rule 1 (Access Rule):
 * Only authenticated users with the lab_staff role can upload test results.
 */

/**
 * Restrict route access to users whose role matches one of the allowed roles.
 * Returns HTTP 401 if unauthenticated or HTTP 403 if role is not permitted.
 *
 * @param {...string} allowedRoles - Permitted roles (e.g., 'lab_staff', 'admin', 'patient')
 * @returns {Function} Express middleware
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before role authorization.'
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden: role '${req.user.role}' is not authorized to perform this action. Required role: ${allowedRoles.join(' or ')}.`
      });
    }

    return next();
  };
}

module.exports = {
  authorizeRoles
};
