const { validationResult } = require('express-validator');

// Middleware to check for validation errors from express-validator
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
      message: 'Validation failed. Please correct the highlighted errors.',
    });
  }
  next();
};

module.exports = validate;
