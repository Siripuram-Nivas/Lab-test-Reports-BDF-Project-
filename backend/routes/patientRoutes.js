/**
 * Patient Management Routes
 * Owners:
 * - ROLE 3 — ASHWANTH (252U1R7072): Auth & Role-based access control
 * - ROLE 4 — SANDEEP SAMUEL (252U1R7076): Patient CRUD & Patient Tests retrieval
 * - ROLE 5 — PRADEEP (252U1R7083): Request & ObjectId validation
 */

const express = require('express');
const {
  createPatient,
  getPatients,
  getPatientById,
  updatePatient,
  deletePatient
} = require('../controllers/patientController');
const { getPatientTests } = require('../controllers/testController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const {
  validateRequest,
  validateObjectIdParam
} = require('../middleware/validationMiddleware');
const {
  validateCreatePatientInput,
  validateUpdatePatientInput
} = require('../validators/patientValidator');

const router = express.Router();

// All patient endpoints require authentication
router.use(protect);

router
  .route('/')
  .post(
    authorizeRoles('lab_staff', 'admin'),
    validateRequest(validateCreatePatientInput),
    createPatient
  )
  .get(authorizeRoles('lab_staff', 'admin', 'patient'), getPatients);

// Retrieve tests belonging to a specific patient
router.get(
  '/:patientId/tests',
  authorizeRoles('lab_staff', 'admin', 'patient'),
  validateObjectIdParam('patientId'),
  getPatientTests
);

router
  .route('/:id')
  .get(
    authorizeRoles('lab_staff', 'admin', 'patient'),
    validateObjectIdParam('id'),
    getPatientById
  )
  .put(
    authorizeRoles('lab_staff', 'admin'),
    validateObjectIdParam('id'),
    validateRequest(validateUpdatePatientInput),
    updatePatient
  )
  .delete(
    authorizeRoles('admin'),
    validateObjectIdParam('id'),
    deletePatient
  );

module.exports = router;
