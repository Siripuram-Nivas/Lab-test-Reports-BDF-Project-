/**
 * Test Model
 * Owners:
 * - ROLE 4 — SANDEEP SAMUEL (252U1R7076): Test schema, patient/user refs, Limit Rule
 * - ROLE 5 — PRADEEP (252U1R7083): Data Rule range validation
 *
 * Enforces:
 * - Rule 2 (Data Rule): minimumRange <= result <= maximumRange
 * - Rule 3 (Limit Rule): published reports cannot be edited or deleted
 */

const mongoose = require('mongoose');

const TEST_STATUSES = ['draft', 'published'];

const testSchema = new mongoose.Schema(
  {
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Patient',
      required: [true, 'Patient reference (patientId) is required']
    },
    testName: {
      type: String,
      required: [true, 'Test name is required'],
      trim: true,
      minlength: [2, 'Test name must be at least 2 characters long'],
      maxlength: [120, 'Test name cannot exceed 120 characters']
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters']
    },
    result: {
      type: Number,
      required: [true, 'Test result value is required']
    },
    minimumRange: {
      type: Number,
      required: [true, 'Minimum accepted value (minimumRange) is required']
    },
    maximumRange: {
      type: Number,
      required: [true, 'Maximum accepted value (maximumRange) is required']
    },
    unit: {
      type: String,
      required: [true, 'Measurement unit is required'],
      trim: true,
      minlength: [1, 'Unit cannot be empty'],
      maxlength: [30, 'Unit cannot exceed 30 characters']
    },
    status: {
      type: String,
      enum: {
        values: TEST_STATUSES,
        message: 'Status must be either draft or published'
      },
      default: 'draft'
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploading lab staff reference (uploadedBy) is required']
    },
    publishedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      }
    }
  }
);

/**
 * Track whether this document was already published when loaded from MongoDB
 * so the Limit Rule can block saves on already-published reports.
 */
testSchema.post('init', function trackInitialStatus(doc) {
  doc._wasPublished = doc.status === 'published';
});

/**
 * Data Rule validation at schema level:
 * Ensure minimumRange <= maximumRange and minimumRange <= result <= maximumRange.
 */
testSchema.pre('validate', function validateResultRange(next) {
  const min = this.minimumRange;
  const max = this.maximumRange;
  const res = this.result;

  if (
    typeof min === 'number' &&
    typeof max === 'number' &&
    Number.isFinite(min) &&
    Number.isFinite(max)
  ) {
    if (min > max) {
      this.invalidate(
        'minimumRange',
        'Minimum accepted value cannot be greater than maximum accepted value'
      );
    } else if (typeof res === 'number' && Number.isFinite(res)) {
      if (res < min || res > max) {
        this.invalidate(
          'result',
          `Result (${res}) must be within the accepted range [${min}, ${max}]`
        );
      }
    }
  }

  next();
});

/**
 * Limit Rule enforcement at schema level:
 * Reject saving modifications to a report that was already published.
 */
testSchema.pre('save', function preventPublishedModification(next) {
  if (!this.isNew && this._wasPublished) {
    const err = new Error('Published report is permanently locked and cannot be edited');
    err.statusCode = 409;
    return next(err);
  }
  return next();
});

/**
 * Limit Rule enforcement at schema level:
 * Reject deleting a report that is already published.
 */
testSchema.pre('deleteOne', { document: true, query: false }, function preventPublishedDeletion(next) {
  if (this.status === 'published' || this._wasPublished) {
    const err = new Error('Published report is permanently locked and cannot be deleted');
    err.statusCode = 409;
    return next(err);
  }
  return next();
});

/**
 * Helper method to check if the report is published.
 *
 * @returns {boolean} True when status is 'published'
 */
testSchema.methods.isPublished = function isPublished() {
  return this.status === 'published';
};

const Test = mongoose.model('Test', testSchema);

module.exports = Test;
module.exports.TEST_STATUSES = TEST_STATUSES;
