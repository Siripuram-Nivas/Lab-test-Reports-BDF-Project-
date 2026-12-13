/**
 * Patient Model
 * Owner: ROLE 4 — SANDEEP SAMUEL (252U1R7076)
 *
 * Defines the Patient schema with unique patientId, demographic details,
 * and optional association to a registered User account.
 */

const mongoose = require('mongoose');

const VALID_GENDERS = ['Male', 'Female', 'Other'];

const patientSchema = new mongoose.Schema(
  {
    patientId: {
      type: String,
      required: [true, 'Patient ID is required'],
      unique: true,
      trim: true,
      uppercase: true,
      minlength: [2, 'Patient ID must be at least 2 characters long'],
      maxlength: [30, 'Patient ID cannot exceed 30 characters']
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    name: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
      minlength: [2, 'Patient name must be at least 2 characters long'],
      maxlength: [100, 'Patient name cannot exceed 100 characters']
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age cannot be negative'],
      max: [150, 'Age cannot exceed 150']
    },
    gender: {
      type: String,
      required: [true, 'Gender is required'],
      enum: {
        values: VALID_GENDERS,
        message: 'Gender must be Male, Female, or Other'
      }
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      match: [
        /^[0-9+\-\s()]{7,20}$/,
        'Please provide a valid phone number'
      ]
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
    address: {
      type: String,
      required: [true, 'Address is required'],
      trim: true,
      minlength: [3, 'Address must be at least 3 characters long'],
      maxlength: [300, 'Address cannot exceed 300 characters']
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

const Patient = mongoose.model('Patient', patientSchema);

module.exports = Patient;
module.exports.VALID_GENDERS = VALID_GENDERS;
