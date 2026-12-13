/**
 * Lab Test Report Routes
 * Owners:
 * - ROLE 3 — ASHWANTH (252U1R7072): Rule 1 Access Rule enforcement (lab_staff only for mutations)
 * - ROLE 4 — SANDEEP SAMUEL (252U1R7076): Test CRUD, filtering, searching, sorting, Rule 3 Limit Rule
 * - ROLE 5 — PRADEEP (252U1R7083): Rule 2 Data Rule & request validation
 */

const express = require('express');
const {
  createTest,
  getTests,
  getTestById,
  updateTest,
  deleteTest,
  publishTest
} = require('../controllers/testController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const {
  validateRequest,
  validateObjectIdParam
} = require('../middleware/validationMiddleware');
const {
  validateCreateTestInput,
  validateUpdateTestInput
} = require('../validators/testValidator');

const router = express.Router();

// All test endpoints require authentication
router.use(protect);

router
  .route('/')
  .post(
    authorizeRoles('lab_staff'),
    validateRequest(validateCreateTestInput),
    createTest
  )
  .get(authorizeRoles('lab_staff', 'admin', 'patient'), getTests);

router.patch(
  '/:id/publish',
  authorizeRoles('lab_staff'),
  validateObjectIdParam('id'),
  publishTest
);

router
  .route('/:id')
  .get(
    authorizeRoles('lab_staff', 'admin', 'patient'),
    validateObjectIdParam('id'),
    getTestById
  )
  .put(
    authorizeRoles('lab_staff'),
    validateObjectIdParam('id'),
    validateRequest(validateUpdateTestInput),
    updateTest
  )
  .delete(
    authorizeRoles('lab_staff'),
    validateObjectIdParam('id'),
    deleteTest
  );

module.exports = router;
