const ApiError = require('../utils/ApiError');

// Validate req.body against a Zod schema before hitting the controller
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const issues = result.error.issues || [];
      const errors = issues.map((issue) => ({
        field: Array.isArray(issue.path) ? issue.path.join('.') : String(issue.path || ''),
        message: issue.message,
      }));
      return next(new ApiError(400, 'Validation failed', errors));
    }

    req.body = result.data;
    next();
  };
}

module.exports = validate;
