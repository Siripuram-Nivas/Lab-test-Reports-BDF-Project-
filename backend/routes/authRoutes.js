/**
 * Authentication Routes
 * Owners:
 * - ROLE 2 — BHARGAV (252U1R7087): /register
 * - ROLE 3 — ASHWANTH (252U1R7072): /login, /me, protect middleware on /me
 */

const express = require('express');
const { register, login, getMe } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const { validateRegisterInput, validateLoginInput } = require('../validators/authValidator');

const router = express.Router();

router.post('/register', validateRequest(validateRegisterInput), register);
router.post('/login', validateRequest(validateLoginInput), login);
router.get('/me', protect, getMe);

module.exports = router;
