/**
 * Lab Test Report Controller
 * Owners:
 * - ROLE 4 — SANDEEP SAMUEL (252U1R7076): Test CRUD, filtering, searching, sorting, Limit Rule
 * - ROLE 5 — PRADEEP (252U1R7083): Data Rule validation enforcement
 *
 * Enforces:
 * - Rule 1 (Access Rule): Only lab_staff can upload, edit, delete, or publish results
 * - Rule 2 (Data Rule): minimumRange <= result <= maximumRange
 * - Rule 3 (Limit Rule): Published reports cannot be edited or deleted
 */

const Test = require('../models/Test');
const Patient = require('../models/Patient');
const { TEST_STATUSES } = require('../models/Test');
const { isValidObjectId } = require('../validators/patientValidator');
const { validateRangeBounds } = require('../validators/testValidator');
const { escapeRegex, buildSortOption } = require('./patientController');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');

const TEST_SORT_FIELDS = [
  'testName',
  'result',
  'status',
  'publishedAt',
  'createdAt',
  'updatedAt'
];

/**
 * Build filter object for listing tests while applying query filters and role scope.
 *
 * @param {object} req
 * @param {string|null} forcedPatientObjectId
 * @returns {Promise<object>}
 */
async function buildTestFilter(req, forcedPatientObjectId = null) {
  const filter = {};

  if (req.user.role === 'patient') {
    if (req.query.status && req.query.status !== 'published') {
      throw new AppError(
        'Forbidden: patients cannot access unpublished draft reports',
        403
      );
    }

    const ownedPatients = await Patient.find({ userId: req.user._id }).select('_id');
    const ownedIds = ownedPatients.map((p) => p._id.toString());

    if (forcedPatientObjectId) {
      if (!ownedIds.includes(forcedPatientObjectId)) {
        throw new AppError(
          'Forbidden: you can only view your own test reports',
          403
        );
      }
      filter.patientId = forcedPatientObjectId;
    } else if (req.query.patientId) {
      if (!isValidObjectId(req.query.patientId)) {
        throw new AppError('Invalid patientId filter: must be a valid MongoDB ObjectId', 400);
      }
      if (!ownedIds.includes(req.query.patientId)) {
        throw new AppError(
          'Forbidden: you can only view your own test reports',
          403
        );
      }
      filter.patientId = req.query.patientId;
    } else {
      filter.patientId = { $in: ownedPatients.map((p) => p._id) };
    }

    // Never expose draft reports to patients
    filter.status = 'published';
  } else {
    if (forcedPatientObjectId) {
      filter.patientId = forcedPatientObjectId;
    } else if (req.query.patientId) {
      if (!isValidObjectId(req.query.patientId)) {
        throw new AppError('Invalid patientId filter: must be a valid MongoDB ObjectId', 400);
      }
      filter.patientId = req.query.patientId;
    }

    if (req.query.status) {
      if (!TEST_STATUSES.includes(req.query.status)) {
        throw new AppError("Invalid status filter: must be 'draft' or 'published'", 400);
      }
      filter.status = req.query.status;
    }
  }

  if (typeof req.query.testName === 'string' && req.query.testName.trim()) {
    filter.testName = new RegExp(escapeRegex(req.query.testName.trim()), 'i');
  }

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const searchRegex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [
      { testName: searchRegex },
      { description: searchRegex },
      { unit: searchRegex }
    ];
  }

  return filter;
}

/**
 * @desc    Upload a new lab test report (starts in draft status)
 * @route   POST /api/tests
 * @access  Private (lab_staff only)
 */
const createTest = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.body.patientId);
  if (!patient) {
    throw new AppError('Referenced patient not found', 404);
  }

  const test = await Test.create({
    patientId: patient._id,
    testName: req.body.testName.trim(),
    description: req.body.description ? req.body.description.trim() : '',
    result: req.body.result,
    minimumRange: req.body.minimumRange,
    maximumRange: req.body.maximumRange,
    unit: req.body.unit.trim(),
    status: 'draft',
    uploadedBy: req.user._id,
    publishedAt: null
  });

  await test.populate([
    { path: 'patientId', select: 'patientId name age gender email' },
    { path: 'uploadedBy', select: 'name email role' }
  ]);

  return res.status(201).json({
    success: true,
    message: 'Lab test report created in draft status',
    data: test
  });
});

/**
 * @desc    Retrieve lab test reports with filtering, search, sorting, and pagination
 * @route   GET /api/tests
 * @access  Private (lab_staff, admin, or patient for own published reports)
 */
const getTests = asyncHandler(async (req, res) => {
  const filter = await buildTestFilter(req, null);
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const sortOption = buildSortOption(req.query, TEST_SORT_FIELDS);

  const [tests, total] = await Promise.all([
    Test.find(filter)
      .populate('patientId', 'patientId name age gender email')
      .populate('uploadedBy', 'name email role')
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Test.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    count: tests.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    data: tests
  });
});

/**
 * @desc    Retrieve a single lab test report by ID
 * @route   GET /api/tests/:id
 * @access  Private (lab_staff, admin, or owning patient if published)
 */
const getTestById = asyncHandler(async (req, res) => {
  const test = await Test.findById(req.params.id)
    .populate('patientId', 'patientId name age gender email userId')
    .populate('uploadedBy', 'name email role');

  if (!test) {
    throw new AppError('Lab test report not found', 404);
  }

  if (req.user.role === 'patient') {
    const ownerUserId = test.patientId && test.patientId.userId
      ? test.patientId.userId.toString()
      : null;

    if (!ownerUserId || ownerUserId !== req.user._id.toString()) {
      throw new AppError(
        "Forbidden: you cannot access another patient's test report",
        403
      );
    }

    if (test.status !== 'published') {
      throw new AppError(
        'Forbidden: unpublished draft reports are not accessible to patients',
        403
      );
    }
  }

  return res.status(200).json({
    success: true,
    data: test
  });
});

/**
 * @desc    Update a draft lab test report
 * @route   PUT /api/tests/:id
 * @access  Private (lab_staff only)
 */
const updateTest = asyncHandler(async (req, res) => {
  const test = await Test.findById(req.params.id);
  if (!test) {
    throw new AppError('Lab test report not found', 404);
  }

  // Rule 3 (Limit Rule): Published reports are permanently locked
  if (test.status === 'published') {
    throw new AppError(
      'Published report is permanently locked and cannot be edited',
      409
    );
  }

  if (req.body.patientId !== undefined) {
    const patient = await Patient.findById(req.body.patientId);
    if (!patient) {
      throw new AppError('Referenced patient not found', 404);
    }
    test.patientId = patient._id;
  }

  const nextMin =
    req.body.minimumRange !== undefined ? req.body.minimumRange : test.minimumRange;
  const nextMax =
    req.body.maximumRange !== undefined ? req.body.maximumRange : test.maximumRange;
  const nextResult =
    req.body.result !== undefined ? req.body.result : test.result;

  // Rule 2 (Data Rule): Re-validate combined range bounds when any numeric field changes
  const rangeErrors = validateRangeBounds(nextResult, nextMin, nextMax);
  if (rangeErrors.length > 0) {
    throw new AppError(rangeErrors[0].message, 400, rangeErrors);
  }

  if (req.body.testName !== undefined) test.testName = req.body.testName.trim();
  if (req.body.description !== undefined) test.description = req.body.description.trim();
  if (req.body.unit !== undefined) test.unit = req.body.unit.trim();
  test.minimumRange = nextMin;
  test.maximumRange = nextMax;
  test.result = nextResult;

  const updatedTest = await test.save();
  await updatedTest.populate([
    { path: 'patientId', select: 'patientId name age gender email' },
    { path: 'uploadedBy', select: 'name email role' }
  ]);

  return res.status(200).json({
    success: true,
    message: 'Draft test report updated successfully',
    data: updatedTest
  });
});

/**
 * @desc    Delete a draft lab test report
 * @route   DELETE /api/tests/:id
 * @access  Private (lab_staff only)
 */
const deleteTest = asyncHandler(async (req, res) => {
  const test = await Test.findById(req.params.id);
  if (!test) {
    throw new AppError('Lab test report not found', 404);
  }

  // Rule 3 (Limit Rule): Published reports are permanently locked against deletion
  if (test.status === 'published') {
    throw new AppError(
      'Published report is permanently locked and cannot be deleted',
      409
    );
  }

  await test.deleteOne();

  return res.status(200).json({
    success: true,
    message: 'Draft test report deleted successfully'
  });
});

/**
 * @desc    Publish a draft lab test report (permanently locks it)
 * @route   PATCH /api/tests/:id/publish
 * @access  Private (lab_staff only)
 */
const publishTest = asyncHandler(async (req, res) => {
  const test = await Test.findById(req.params.id);
  if (!test) {
    throw new AppError('Lab test report not found', 404);
  }

  if (test.status === 'published') {
    throw new AppError('Test report is already published', 409);
  }

  // Safeguard Rule 2 before publishing
  const rangeErrors = validateRangeBounds(
    test.result,
    test.minimumRange,
    test.maximumRange
  );
  if (rangeErrors.length > 0) {
    throw new AppError(rangeErrors[0].message, 400, rangeErrors);
  }

  test.status = 'published';
  test.publishedAt = new Date();

  const publishedTest = await test.save();
  await publishedTest.populate([
    { path: 'patientId', select: 'patientId name age gender email' },
    { path: 'uploadedBy', select: 'name email role' }
  ]);

  return res.status(200).json({
    success: true,
    message: 'Test report published successfully and permanently locked',
    data: publishedTest
  });
});

/**
 * @desc    Retrieve all accessible lab test reports for a specific patient
 * @route   GET /api/patients/:patientId/tests
 * @access  Private (lab_staff, admin, or owning patient for published reports)
 */
const getPatientTests = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.patientId);
  if (!patient) {
    throw new AppError('Patient not found', 404);
  }

  const filter = await buildTestFilter(req, patient._id.toString());
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;
  const sortOption = buildSortOption(req.query, TEST_SORT_FIELDS);

  const [tests, total] = await Promise.all([
    Test.find(filter)
      .populate('patientId', 'patientId name age gender email')
      .populate('uploadedBy', 'name email role')
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Test.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    patient: {
      id: patient._id,
      patientId: patient.patientId,
      name: patient.name
    },
    count: tests.length,
    total,
    page,
    totalPages: Math.ceil(total / limit) || 1,
    data: tests
  });
});

module.exports = {
  createTest,
  getTests,
  getTestById,
  updateTest,
  deleteTest,
  publishTest,
  getPatientTests
};
