/**
 * Lab Test Report Input Validator
 * Owner: ROLE 5 — PRADEEP (252U1R7083)
 *
 * Enforces Rule 2 (Data Rule):
 *   minimumRange <= result <= maximumRange
 * and validates all required test fields, numeric types, and ObjectIds.
 */

const { TEST_STATUSES } = require('../models/Test');
const { isValidObjectId } = require('./patientValidator');

/**
 * Check whether a value is a finite JavaScript number.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Validate numeric result against minimum and maximum accepted range.
 *
 * @param {number} result
 * @param {number} minimumRange
 * @param {number} maximumRange
 * @returns {Array<{field: string, message: string}>}
 */
function validateRangeBounds(result, minimumRange, maximumRange) {
  const errors = [];

  if (minimumRange > maximumRange) {
    errors.push({
      field: 'minimumRange',
      message: 'Minimum accepted value cannot be greater than maximum accepted value'
    });
    return errors;
  }

  if (result < minimumRange || result > maximumRange) {
    errors.push({
      field: 'result',
      message: `Test result (${result}) is outside the accepted range [${minimumRange}, ${maximumRange}]`
    });
  }

  return errors;
}

/**
 * Validate POST /api/tests payload.
 *
 * @param {object} body
 * @returns {{ errors: Array<{field: string, message: string}> }}
 */
function validateCreateTestInput(body) {
  const errors = [];
  const data = body || {};

  if (!isValidObjectId(data.patientId)) {
    errors.push({ field: 'patientId', message: 'A valid MongoDB ObjectId patientId is required' });
  }

  if (typeof data.testName !== 'string' || data.testName.trim().length < 2) {
    errors.push({ field: 'testName', message: 'Test name is required and must be at least 2 characters' });
  } else if (data.testName.trim().length > 120) {
    errors.push({ field: 'testName', message: 'Test name cannot exceed 120 characters' });
  }

  if (data.description !== undefined) {
    if (typeof data.description !== 'string' || data.description.trim().length > 500) {
      errors.push({ field: 'description', message: 'Description must be a string up to 500 characters' });
    }
  }

  if (!isFiniteNumber(data.minimumRange)) {
    errors.push({ field: 'minimumRange', message: 'Minimum accepted value (minimumRange) must be a valid number' });
  }

  if (!isFiniteNumber(data.maximumRange)) {
    errors.push({ field: 'maximumRange', message: 'Maximum accepted value (maximumRange) must be a valid number' });
  }

  if (!isFiniteNumber(data.result)) {
    errors.push({ field: 'result', message: 'Actual test result (result) must be a valid number' });
  }

  if (typeof data.unit !== 'string' || data.unit.trim().length === 0) {
    errors.push({ field: 'unit', message: 'Measurement unit is required' });
  } else if (data.unit.trim().length > 30) {
    errors.push({ field: 'unit', message: 'Unit cannot exceed 30 characters' });
  }

  if (data.status !== undefined) {
    if (!TEST_STATUSES.includes(data.status)) {
      errors.push({ field: 'status', message: 'Status must be draft or published' });
    } else if (data.status !== 'draft') {
      errors.push({
        field: 'status',
        message: 'New test reports must start in draft status; use PATCH /api/tests/:id/publish to publish'
      });
    }
  }

  if (
    isFiniteNumber(data.result) &&
    isFiniteNumber(data.minimumRange) &&
    isFiniteNumber(data.maximumRange)
  ) {
    errors.push(...validateRangeBounds(data.result, data.minimumRange, data.maximumRange));
  }

  return { errors };
}

/**
 * Validate PUT /api/tests/:id payload for draft updates.
 *
 * @param {object} body
 * @returns {{ errors: Array<{field: string, message: string}> }}
 */
function validateUpdateTestInput(body) {
  const errors = [];
  const data = body || {};
  const allowedFields = [
    'patientId',
    'testName',
    'description',
    'result',
    'minimumRange',
    'maximumRange',
    'unit'
  ];

  if (data.status !== undefined) {
    if (!TEST_STATUSES.includes(data.status)) {
      errors.push({ field: 'status', message: 'Status must be draft or published' });
    } else if (data.status === 'published') {
      errors.push({
        field: 'status',
        message: 'Reports cannot be published via PUT; use PATCH /api/tests/:id/publish'
      });
    }
  }

  const hasAnyUpdatableField = allowedFields.some((key) => data[key] !== undefined);
  if (!hasAnyUpdatableField && errors.length === 0) {
    errors.push({ field: 'body', message: 'At least one test field must be provided for update' });
    return { errors };
  }

  if (data.patientId !== undefined && !isValidObjectId(data.patientId)) {
    errors.push({ field: 'patientId', message: 'patientId must be a valid MongoDB ObjectId' });
  }

  if (data.testName !== undefined) {
    if (typeof data.testName !== 'string' || data.testName.trim().length < 2 || data.testName.trim().length > 120) {
      errors.push({ field: 'testName', message: 'Test name must be between 2 and 120 characters' });
    }
  }

  if (data.description !== undefined) {
    if (typeof data.description !== 'string' || data.description.trim().length > 500) {
      errors.push({ field: 'description', message: 'Description must be a string up to 500 characters' });
    }
  }

  if (data.minimumRange !== undefined && !isFiniteNumber(data.minimumRange)) {
    errors.push({ field: 'minimumRange', message: 'minimumRange must be a valid number' });
  }

  if (data.maximumRange !== undefined && !isFiniteNumber(data.maximumRange)) {
    errors.push({ field: 'maximumRange', message: 'maximumRange must be a valid number' });
  }

  if (data.result !== undefined && !isFiniteNumber(data.result)) {
    errors.push({ field: 'result', message: 'result must be a valid number' });
  }

  if (data.unit !== undefined) {
    if (typeof data.unit !== 'string' || data.unit.trim().length === 0 || data.unit.trim().length > 30) {
      errors.push({ field: 'unit', message: 'Unit must be between 1 and 30 characters' });
    }
  }

  if (
    isFiniteNumber(data.minimumRange) &&
    isFiniteNumber(data.maximumRange) &&
    data.minimumRange > data.maximumRange
  ) {
    errors.push({
      field: 'minimumRange',
      message: 'Minimum accepted value cannot be greater than maximum accepted value'
    });
  }

  if (
    isFiniteNumber(data.result) &&
    isFiniteNumber(data.minimumRange) &&
    isFiniteNumber(data.maximumRange)
  ) {
    errors.push(...validateRangeBounds(data.result, data.minimumRange, data.maximumRange));
  }

  return { errors };
}

module.exports = {
  isFiniteNumber,
  validateRangeBounds,
  validateCreateTestInput,
  validateUpdateTestInput
};
