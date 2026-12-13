/**
 * Patient Management Controller
 * Owner: ROLE 4 — SANDEEP SAMUEL (252U1R7076)
 *
 * Implements Patient CRUD operations, query filtering, searching, sorting,
 * pagination, and patient-level access restrictions.
 */

const Patient = require('../models/Patient');
const User = require('../models/User');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');

/**
 * Escape special regular expression characters in search inputs.
 *
 * @param {string} value
 * @returns {string}
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Build Mongoose sort specification from query parameters.
 * Supports sortBy + order or sort=-field syntax.
 *
 * @param {object} query
 * @param {string[]} allowedFields
 * @returns {object}
 */
function buildSortOption(query, allowedFields) {
  const sortObj = {};

  if (typeof query.sortBy === 'string' && allowedFields.includes(query.sortBy)) {
    const order = String(query.order || 'desc').toLowerCase() === 'asc' ? 1 : -1;
    sortObj[query.sortBy] = order;
    return sortObj;
  }

  if (typeof query.sort === 'string' && query.sort.trim()) {
    const raw = query.sort.trim();
    const isDesc = raw.startsWith('-');
    const field = isDesc ? raw.slice(1) : raw;
    if (allowedFields.includes(field)) {
      sortObj[field] = isDesc ? -1 : 1;
      return sortObj;
    }
  }

  sortObj.createdAt = -1;
  return sortObj;
}

/**
 * @desc    Create a new patient record
 * @route   POST /api/patients
 * @access  Private (lab_staff, admin)
 */
const createPatient = asyncHandler(async (req, res) => {
  const patientId = req.body.patientId.trim().toUpperCase();
  const email = req.body.email.trim().toLowerCase();

  const existingById = await Patient.findOne({ patientId });
  if (existingById) {
    throw new AppError(`Patient with patientId '${patientId}' already exists`, 409);
  }

  const existingByEmail = await Patient.findOne({ email });
  if (existingByEmail) {
    throw new AppError(`Patient with email '${email}' already exists`, 409);
  }

  let linkedUserId = req.body.userId || null;
  if (linkedUserId) {
    const userExists = await User.findById(linkedUserId);
    if (!userExists) {
      throw new AppError('Referenced user account (userId) not found', 404);
    }
  } else {
    const matchingUser = await User.findOne({ email, role: 'patient' });
    if (matchingUser) {
      linkedUserId = matchingUser._id;
    }
  }

  const patient = await Patient.create({
    patientId,
    userId: linkedUserId,
    name: req.body.name.trim(),
    age: req.body.age,
    gender: req.body.gender,
    phone: req.body.phone.trim(),
    email,
    address: req.body.address.trim()
  });

  return res.status(201).json({
    success: true,
    message: 'Patient created successfully',
    data: patient
  });
});

/**
 * @desc    Retrieve patients with filtering, search, sorting, and pagination
 * @route   GET /api/patients
 * @access  Private (lab_staff, admin, or patient for own profile)
 */
const getPatients = asyncHandler(async (req, res) => {
  const filter = {};

  // Patients can only access their own linked patient record(s)
  if (req.user.role === 'patient') {
    filter.userId = req.user._id;
  }

  if (typeof req.query.patientId === 'string' && req.query.patientId.trim()) {
    filter.patientId = req.query.patientId.trim().toUpperCase();
  }

  if (typeof req.query.gender === 'string' && req.query.gender.trim()) {
    const g = req.query.gender.trim();
    filter.gender = new RegExp(`^${escapeRegex(g)}$`, 'i');
  }

  if (req.query.age !== undefined && req.query.age !== '') {
    const exactAge = Number(req.query.age);
    if (!Number.isFinite(exactAge) || exactAge < 0) {
      throw new AppError('age filter must be a valid non-negative number', 400);
    }
    filter.age = exactAge;
  } else if (req.query.minAge !== undefined || req.query.maxAge !== undefined) {
    filter.age = {};
    if (req.query.minAge !== undefined && req.query.minAge !== '') {
      const minAge = Number(req.query.minAge);
      if (!Number.isFinite(minAge) || minAge < 0) {
        throw new AppError('minAge filter must be a valid non-negative number', 400);
      }
      filter.age.$gte = minAge;
    }
    if (req.query.maxAge !== undefined && req.query.maxAge !== '') {
      const maxAge = Number(req.query.maxAge);
      if (!Number.isFinite(maxAge) || maxAge < 0) {
        throw new AppError('maxAge filter must be a valid non-negative number', 400);
      }
      filter.age.$lte = maxAge;
    }
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const searchRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [
      { name: searchRegex },
      { patientId: searchRegex },
      { email: searchRegex },
      { phone: searchRegex }
    ];
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const sortOption = buildSortOption(req.query, [
    'name',
    'age',
    'patientId',
    'createdAt',
    'updatedAt'
  ]);

  const [patients, total] = await Promise.all([
    Patient.find(filter).sort(sortOption).skip(skip).limit(limit),
    Patient.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    count: patients.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    data: patients
  });
});

/**
 * @desc    Retrieve a single patient by MongoDB ID
 * @route   GET /api/patients/:id
 * @access  Private (lab_staff, admin, or owning patient)
 */
const getPatientById = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    throw new AppError('Patient not found', 404);
  }

  if (req.user.role === 'patient') {
    const isOwner =
      patient.userId && patient.userId.toString() === req.user._id.toString();
    if (!isOwner) {
      throw new AppError('Forbidden: you can only access your own patient profile', 403);
    }
  }

  return res.status(200).json({
    success: true,
    data: patient
  });
});

/**
 * @desc    Update a patient record
 * @route   PUT /api/patients/:id
 * @access  Private (lab_staff, admin)
 */
const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    throw new AppError('Patient not found', 404);
  }

  if (req.body.patientId !== undefined) {
    const normalizedId = req.body.patientId.trim().toUpperCase();
    const duplicate = await Patient.findOne({
      patientId: normalizedId,
      _id: { $ne: patient._id }
    });
    if (duplicate) {
      throw new AppError(`Patient with patientId '${normalizedId}' already exists`, 409);
    }
    patient.patientId = normalizedId;
  }

  if (req.body.email !== undefined) {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const duplicate = await Patient.findOne({
      email: normalizedEmail,
      _id: { $ne: patient._id }
    });
    if (duplicate) {
      throw new AppError(`Patient with email '${normalizedEmail}' already exists`, 409);
    }
    patient.email = normalizedEmail;
  }

  if (req.body.userId !== undefined) {
    if (req.body.userId === null) {
      patient.userId = null;
    } else {
      const userExists = await User.findById(req.body.userId);
      if (!userExists) {
        throw new AppError('Referenced user account (userId) not found', 404);
      }
      patient.userId = req.body.userId;
    }
  }

  if (req.body.name !== undefined) patient.name = req.body.name.trim();
  if (req.body.age !== undefined) patient.age = req.body.age;
  if (req.body.gender !== undefined) patient.gender = req.body.gender;
  if (req.body.phone !== undefined) patient.phone = req.body.phone.trim();
  if (req.body.address !== undefined) patient.address = req.body.address.trim();

  const updatedPatient = await patient.save();

  return res.status(200).json({
    success: true,
    message: 'Patient updated successfully',
    data: updatedPatient
  });
});

/**
 * @desc    Delete a patient record
 * @route   DELETE /api/patients/:id
 * @access  Private (admin)
 */
const deletePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id);
  if (!patient) {
    throw new AppError('Patient not found', 404);
  }

  await patient.deleteOne();

  return res.status(200).json({
    success: true,
    message: 'Patient deleted successfully'
  });
});

module.exports = {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient,
  escapeRegex,
  buildSortOption
};
