/**
 * Authentication & User Input Validator
 * Owners:
 * - ROLE 2 — BHARGAV (252U1R7087): Registration & user validation
 * - ROLE 5 — PRADEEP (252U1R7083): Centralized validation rules
 */

const { USER_ROLES } = require('../models/User');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate user registration request body.
 * Blocks public self-registration as lab_staff or admin.
 *
 * @param {object} body - Request body
 * @returns {{ errors: Array<{field: string, message: string}>, statusCode?: number }}
 */
function validateRegisterInput(body) {
  const errors = [];
  const data = body || {};

  if (typeof data.name !== 'string' || data.name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Name is required and must be at least 2 characters' });
  } else if (data.name.trim().length > 100) {
    errors.push({ field: 'name', message: 'Name cannot exceed 100 characters' });
  }

  if (typeof data.email !== 'string' || !EMAIL_REGEX.test(data.email.trim())) {
    errors.push({ field: 'email', message: 'A valid email address is required' });
  }

  if (typeof data.password !== 'string' || data.password.length < 6) {
    errors.push({ field: 'password', message: 'Password is required and must be at least 6 characters' });
  }

  if (data.role !== undefined) {
    if (!USER_ROLES.includes(data.role)) {
      errors.push({ field: 'role', message: 'Role must be patient, lab_staff, or admin' });
    } else if (data.role !== 'patient') {
      return {
        statusCode: 403,
        errors: [
          {
            field: 'role',
            message:
              'Self-registration as lab_staff or admin is forbidden. Public registration is restricted to patients.'
          }
        ]
      };
    }
  }

  return { errors };
}

/**
 * Validate user login request body.
 *
 * @param {object} body - Request body
 * @returns {{ errors: Array<{field: string, message: string}> }}
 */
function validateLoginInput(body) {
  const errors = [];
  const data = body || {};

  if (typeof data.email !== 'string' || !EMAIL_REGEX.test(data.email.trim())) {
    errors.push({ field: 'email', message: 'A valid email address is required' });
  }

  if (typeof data.password !== 'string' || data.password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  return { errors };
}

module.exports = {
  EMAIL_REGEX,
  validateRegisterInput,
  validateLoginInput
};
