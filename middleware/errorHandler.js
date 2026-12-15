/**
 * Global error-handling middleware.
 * Returns a consistent JSON { message } response for all errors.
 */
function errorHandler(err, req, res, next) {
  console.error(err.stack || err.message);

  // Handle malformed JSON body errors from express.json()
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'Invalid JSON payload' });
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ message: messages.join(', ') });
  }

  // Handle invalid Mongoose ObjectId cast errors
  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid slot ID format' });
  }

  // Handle MongoDB duplicate key errors (e.g. unique email)
  if (err.code === 11000) {
    return res.status(409).json({ message: 'Duplicate field value entered' });
  }

  const statusCode = err.status || 500;
  return res.status(statusCode).json({
    message: err.message || 'Internal Server Error',
  });
}

module.exports = errorHandler;
