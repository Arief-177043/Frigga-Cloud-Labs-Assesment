// An error we throw on purpose, carrying the HTTP status code to send back.
class AppError extends Error {
  constructor(message, statusCode = 500, errors) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors; // optional: [{ field, message }]
    this.isOperational = true;
  }
}

module.exports = AppError;
