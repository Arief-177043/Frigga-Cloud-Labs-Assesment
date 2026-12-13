const mongoose = require('mongoose');
const Application = require('../models/Application');
const { STATUSES } = require('../models/Application');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

// Only these fields may be written by the client. This prevents mass assignment
// (e.g. a client sending { user: "someone else's id" }).
const WRITABLE_FIELDS = ['company', 'role', 'status', 'jobLink', 'location', 'salary', 'notes', 'appliedDate'];

function pickWritable(body = {}) {
  const data = {};
  for (const key of WRITABLE_FIELDS) {
    if (body[key] !== undefined) data[key] = body[key];
  }
  // Treat empty values for optional numeric/date fields as "not set".
  if (data.salary === '' || data.salary === null) delete data.salary;
  if (data.appliedDate === '') delete data.appliedDate;
  return data;
}

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// POST /api/applications
exports.create = asyncHandler(async (req, res) => {
  const application = await Application.create({ ...pickWritable(req.body), user: req.user._id });
  res.status(201).json({ application });
});

// GET /api/applications?status=Interview&q=google
exports.list = asyncHandler(async (req, res) => {
  const { status, q } = req.query;
  const filter = { user: req.user._id }; // always scoped to the logged-in user

  if (status) {
    if (!STATUSES.includes(status)) {
      throw new AppError(`Status must be one of: ${STATUSES.join(', ')}`, 400);
    }
    filter.status = status;
  }

  if (q && typeof q === 'string' && q.trim()) {
    const pattern = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }];
  }

  const applications = await Application.find(filter).sort({ appliedDate: -1, createdAt: -1 });
  res.json({ count: applications.length, applications });
});

// GET /api/applications/stats  -> { Applied: n, Interview: n, Offer: n, Rejected: n, total: n }
exports.stats = asyncHandler(async (req, res) => {
  const rows = await Application.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const stats = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  let total = 0;
  for (const { _id, count } of rows) {
    stats[_id] = count;
    total += count;
  }
  res.json({ stats: { ...stats, total } });
});

// GET /api/applications/:id
exports.getOne = asyncHandler(async (req, res) => {
  const application = await Application.findOne({ _id: req.params.id, user: req.user._id });
  if (!application) throw new AppError('Application not found.', 404);
  res.json({ application });
});

// PUT /api/applications/:id
exports.update = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id }, // another user's id simply won't match -> 404
    pickWritable(req.body),
    { new: true, runValidators: true }
  );
  if (!application) throw new AppError('Application not found.', 404);
  res.json({ application });
});

// DELETE /api/applications/:id
exports.remove = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!application) throw new AppError('Application not found.', 404);
  res.json({ message: 'Application deleted.' });
});
