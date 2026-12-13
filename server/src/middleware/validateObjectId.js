const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

// Rejects malformed ids early with a clear 400 instead of a Mongoose CastError.
module.exports = (req, _res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return next(new AppError('Invalid application id.', 400));
  }
  next();
};
