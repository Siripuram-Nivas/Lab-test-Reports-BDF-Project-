/**
 * Patient Input Validator
 * Owner: ROLE 5 — PRADEEP (252U1R7083)
 *
 * Validates patient creation and update payloads, ObjectId references,
 * email format, phone format, age bounds, and gender values.
 */

const { VALID_GENDERS } = require('../models/Patient');
const { EMAIL_REGEX } = require('./authValidator');

const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

/**
 * Normalize gender input case-insensitively to canonical enum values.
 *
 * @param {unknown} value
 * @returns {string|null}
 */
function normalizeGender(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const normalized = value.trim().toLowerCase();
  const match = VALID_GENDERS.find((g) => g.toLowerCase() === normalized);
  return match || null;
}

/**
 * Validate MongoDB ObjectId string format (24 hex characters).
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function isValidObjectId(value) {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value.trim());
}

/**
 * Validate POST /api/patients payload.
 *
 * @param {object} body
 * @returns {{ errors: Array<{field: string, message: string}> }}
 */
function validateCreatePatientInput(body) {
  const errors = [];
  const data = body || {};

  if (typeof data.patientId !== 'string' || data.patientId.trim().length < 2) {
    errors.push({
      field: 'patientId',
      message: 'Patient ID is required and must be at least 2 characters'
    });
  } else if (data.patientId.trim().length > 30) {
    errors.push({ field: 'patientId', message: 'Patient ID cannot exceed 30 characters' });
  }

  if (typeof data.name !== 'string' || data.name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Patient name is required and must be at least 2 characters' });
  } else if (data.name.trim().length > 100) {
    errors.push({ field: 'name', message: 'Patient name cannot exceed 100 characters' });
  }

  if (typeof data.age !== 'number' || !Number.isFinite(data.age) || data.age < 0 || data.age > 150) {
    errors.push({ field: 'age', message: 'Age must be a valid number between 0 and 150' });
  }

  const canonicalGender = normalizeGender(data.gender);
  if (!canonicalGender) {
    errors.push({ field: 'gender', message: 'Gender must be Male, Female, or Other' });
  } else {
    data.gender = canonicalGender;
  }

  if (typeof data.phone !== 'string' || !PHONE_REGEX.test(data.phone.trim())) {
    errors.push({ field: 'phone', message: 'A valid phone number (7-20 characters) is required' });
  }

  if (typeof data.email !== 'string' || !EMAIL_REGEX.test(data.email.trim())) {
    errors.push({ field: 'email', message: 'A valid email address is required' });
  }

  if (typeof data.address !== 'string' || data.address.trim().length < 3) {
    errors.push({ field: 'address', message: 'Address is required and must be at least 3 characters' });
  } else if (data.address.trim().length > 300) {
    errors.push({ field: 'address', message: 'Address cannot exceed 300 characters' });
  }

  if (data.userId !== undefined && data.userId !== null && !isValidObjectId(data.userId)) {
    errors.push({ field: 'userId', message: 'userId must be a valid MongoDB ObjectId' });
  }

  return { errors };
}

/**
 * Validate PUT /api/patients/:id payload.
 *
 * @param {object} body
 * @returns {{ errors: Array<{field: string, message: string}> }}
 */
function validateUpdatePatientInput(body) {
  const errors = [];
  const data = body || {};
  const allowedFields = ['patientId', 'name', 'age', 'gender', 'phone', 'email', 'address', 'userId'];
  const hasAnyField = allowedFields.some((key) => data[key] !== undefined);

  if (!hasAnyField) {
    errors.push({ field: 'body', message: 'At least one patient field must be provided for update' });
    return { errors };
  }

  if (data.patientId !== undefined) {
    if (typeof data.patientId !== 'string' || data.patientId.trim().length < 2 || data.patientId.trim().length > 30) {
      errors.push({ field: 'patientId', message: 'Patient ID must be between 2 and 30 characters' });
    }
  }

  if (data.name !== undefined) {
    if (typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 100) {
      errors.push({ field: 'name', message: 'Patient name must be between 2 and 100 characters' });
    }
  }

  if (data.age !== undefined) {
    if (typeof data.age !== 'number' || !Number.isFinite(data.age) || data.age < 0 || data.age > 150) {
      errors.push({ field: 'age', message: 'Age must be a valid number between 0 and 150' });
    }
  }

  if (data.gender !== undefined) {
    const canonicalGender = normalizeGender(data.gender);
    if (!canonicalGender) {
      errors.push({ field: 'gender', message: 'Gender must be Male, Female, or Other' });
    } else {
      data.gender = canonicalGender;
    }
  }

  if (data.phone !== undefined) {
    if (typeof data.phone !== 'string' || !PHONE_REGEX.test(data.phone.trim())) {
      errors.push({ field: 'phone', message: 'Phone must be a valid phone number (7-20 characters)' });
    }
  }

  if (data.email !== undefined) {
    if (typeof data.email !== 'string' || !EMAIL_REGEX.test(data.email.trim())) {
      errors.push({ field: 'email', message: 'Email must be a valid email address' });
    }
  }

  if (data.address !== undefined) {
    if (typeof data.address !== 'string' || data.address.trim().length < 3 || data.address.trim().length > 300) {
      errors.push({ field: 'address', message: 'Address must be between 3 and 300 characters' });
    }
  }

  if (data.userId !== undefined && data.userId !== null && !isValidObjectId(data.userId)) {
    errors.push({ field: 'userId', message: 'userId must be a valid MongoDB ObjectId' });
  }

  return { errors };
}

module.exports = {
  OBJECT_ID_REGEX,
  isValidObjectId,
  normalizeGender,
  validateCreatePatientInput,
  validateUpdatePatientInput
};
