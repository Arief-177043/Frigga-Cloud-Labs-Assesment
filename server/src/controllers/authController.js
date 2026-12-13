const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body || {};

  // Mongoose validators produce field-level messages for format/length rules;
  // here we only guard against non-string input (e.g. NoSQL operator objects).
  for (const [field, value] of Object.entries({ name, email, password })) {
    if (value !== undefined && typeof value !== 'string') {
      throw new AppError(`${field} must be text.`, 400, [{ field, message: `${field} must be text.` }]);
    }
  }

  const user = await User.create({ name, email, password });
  res.status(201).json({ token: signToken(user._id), user });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  // Same message for "no such user" and "wrong password" so emails can't be probed.
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  res.json({ token: signToken(user._id), user });
});

// GET /api/auth/me  (used by the client to restore a session on page load)
exports.me = (req, res) => {
  res.json({ user: req.user });
};
