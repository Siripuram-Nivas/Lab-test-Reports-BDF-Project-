/**
 * Authentication Controller
 * Owners:
 * - ROLE 2 — BHARGAV (252U1R7087): User registration (POST /api/auth/register)
 * - ROLE 3 — ASHWANTH (252U1R7072): Login, JWT issuance, and current user (POST /api/auth/login, GET /api/auth/me)
 */

const User = require('../models/User');
const Patient = require('../models/Patient');
const { generateToken } = require('../utils/generateToken');
const { AppError, asyncHandler } = require('../middleware/errorMiddleware');

/**
 * Format user object safely for API responses (never includes password).
 *
 * @param {object} user
 * @returns {object}
 */
function formatUserResponse(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt
  };
}

/**
 * @desc    Register a new patient user
 * @route   POST /api/auth/register
 * @access  Public (restricted to 'patient' role)
 * @owner   ROLE 2 — BHARGAV (252U1R7087)
 */
const register = asyncHandler(async (req, res) => {
  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const { password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  // Enforce public registration role restriction (lab_staff/admin cannot self-register)
  const user = await User.create({
    name,
    email,
    password,
    role: 'patient'
  });

  // Automatically link to an existing unlinked Patient record with the same email, if present
  await Patient.findOneAndUpdate(
    { email, userId: null },
    { userId: user._id }
  );

  const token = generateToken(user);

  return res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user: formatUserResponse(user)
  });
});

/**
 * @desc    Authenticate user and issue JWT token
 * @route   POST /api/auth/login
 * @access  Public
 * @owner   ROLE 3 — ASHWANTH (252U1R7072)
 */
const login = asyncHandler(async (req, res) => {
  const email = req.body.email.trim().toLowerCase();
  const { password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = generateToken(user);

  return res.status(200).json({
    success: true,
    message: 'Login successful',
    token,
    user: formatUserResponse(user)
  });
});

/**
 * @desc    Get currently authenticated user profile
 * @route   GET /api/auth/me
 * @access  Private (Authenticated users)
 * @owner   ROLE 3 — ASHWANTH (252U1R7072)
 */
const getMe = asyncHandler(async (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUserResponse(req.user)
  });
});

module.exports = {
  register,
  login,
  getMe
};
