const multer = require('multer');
const { AppError } = require('../utils/errors');

const notFound = (req, _res, next) => next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.expose ? err.message : 'Something went wrong on our side. Please try again.';

  if (err instanceof multer.MulterError) {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large. Maximum size is 5 MB.' : `Upload problem: ${err.message}`;
  } else if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.name === 'CastError') {
    status = 404;
    message = 'That item could not be found.';
  } else if (err.code === 11000) {
    status = 409;
    message = 'An account with this email already exists.';
  } else if (err.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid request body.';
  }

  if (status >= 500) console.error(err);
  res.status(status).json({ message });
};

module.exports = { notFound, errorHandler };
