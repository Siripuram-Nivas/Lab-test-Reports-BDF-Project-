/**
 * User Model
 * Owner: ROLE 2 — BHARGAV (252U1R7087)
 *
 * Defines the User schema for patients, lab staff, and administrators.
 * Enforces password hashing with bcryptjs and strips password hashes from JSON output.
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const USER_ROLES = ['patient', 'lab_staff', 'admin'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters long'],
      maxlength: [100, 'Name cannot exceed 100 characters']
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        'Please provide a valid email address'
      ]
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters long'],
      select: false
    },
    role: {
      type: String,
      enum: {
        values: USER_ROLES,
        message: 'Role must be patient, lab_staff, or admin'
      },
      default: 'patient'
    }
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      }
    }
  }
);

/**
 * Hash password before saving when password is new or modified.
 */
userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) {
    return next();
  }

  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    return next();
  } catch (err) {
    return next(err);
  }
});

/**
 * Compare a plaintext candidate password against the stored bcrypt hash.
 *
 * @param {string} candidatePassword - Plaintext password from login request
 * @returns {Promise<boolean>} True if password matches
 */
userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  if (!this.password) {
    return false;
  }
  return bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
module.exports.USER_ROLES = USER_ROLES;
