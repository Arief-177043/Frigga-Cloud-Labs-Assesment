const mongoose = require('mongoose');

const STATUSES = ['Applied', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: {
      type: String,
      required: [true, 'Company is required'],
      trim: true,
      maxlength: [100, 'Company must be at most 100 characters'],
    },
    role: {
      type: String,
      required: [true, 'Role is required'],
      trim: true,
      maxlength: [100, 'Role must be at most 100 characters'],
    },
    status: {
      type: String,
      enum: { values: STATUSES, message: `Status must be one of: ${STATUSES.join(', ')}` },
      default: 'Applied',
    },
    jobLink: {
      type: String,
      trim: true,
      validate: {
        validator: (v) => !v || /^https?:\/\/\S+$/i.test(v),
        message: 'Job link must start with http:// or https://',
      },
    },
    location: { type: String, trim: true, maxlength: [100, 'Location must be at most 100 characters'] },
    salary: { type: Number, min: [0, 'Salary cannot be negative'] },
    notes: { type: String, trim: true, maxlength: [1000, 'Notes must be at most 1000 characters'] },
    appliedDate: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUSES = STATUSES;
