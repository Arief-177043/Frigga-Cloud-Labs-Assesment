const AppError = require('../utils/AppError');

// Unknown route -> 404
function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// Single place where every error is turned into a consistent JSON response:
// { message: string, errors?: [{ field, message }] }
// eslint-disable-next-line no-unused-vars
function errorHandler(err, _req, res, _next) {
  let status = err.statusCode || 500;
  let message = err.message;
  let errors = err.errors;

  if (err.name === 'ValidationError') {
    // Mongoose schema validation failed
    status = 400;
    errors = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    message = errors[0]?.message || 'Validation failed';
  } else if (err.name === 'CastError') {
    status = 400;
    message = `Invalid value for ${err.path}`;
    errors = [{ field: err.path, message }];
  } else if (err.code === 11000) {
    // Duplicate key (unique index), e.g. email already registered
    status = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = field === 'email' ? 'An account with this email already exists.' : `Duplicate value for ${field}`;
    errors = [{ field, message }];
  } else if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    status = 401;
    message = err.name === 'TokenExpiredError' ? 'Session expired. Please log in again.' : 'Invalid token. Please log in again.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Request body is not valid JSON.';
  }

  if (status >= 500) {
    console.error(err);
    message = 'Something went wrong on our side. Please try again.';
    errors = undefined;
  }

  res.status(status).json({ message, ...(errors ? { errors } : {}) });
}

module.exports = { notFound, errorHandler };
