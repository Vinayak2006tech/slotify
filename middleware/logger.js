/**
 * Custom request logger middleware.
 * Logs timestamp, HTTP method, and request URL for every incoming request.
 */
function logger(req, res, next) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
}

module.exports = logger;
