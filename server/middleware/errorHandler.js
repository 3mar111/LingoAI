class AppError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
  }
}

function notFoundHandler(req, res, next) {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      code: 'NOT_FOUND',
      message: `API route not found: ${req.method} ${req.path}`
    });
  }
  return next();
}

function errorHandler(err, req, res, _next) {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      code: 'INVALID_JSON',
      message: 'Request body must be valid JSON.'
    });
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      code: 'PAYLOAD_TOO_LARGE',
      message: 'Request payload exceeds the allowed size limit.'
    });
  }

  const statusCode = err.statusCode || 500;
  const code = err.code || 'INTERNAL_SERVER_ERROR';
  const isServerError = statusCode >= 500;

  if (isServerError) {
    console.error(`[LingoAI Error] ${req.method} ${req.path} -> ${code}: ${err.message}`);
  }

  const response = {
    success: false,
    code,
    message: err.isOperational
      ? err.message
      : 'An unexpected server error occurred. Please try again.'
  };

  if (err.details && err.isOperational) {
    response.details = err.details;
  }

  return res.status(statusCode).json(response);
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler
};
