const { body, validationResult } = require('express-validator');
const ErrorResponseDTO = require('../dto/ErrorResponseDTO');
// Validation result handler middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json(
      new ErrorResponseDTO('Validation failed', 400, errors.array())
    );
  }
  
  // Store validated data
  req.validatedData = req.body;
  next();
};

// ========== ADMIN VALIDATION SCHEMAS ==========

const adminLoginValidation = [
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail({ gmail_remove_dots: false }),
  
  body('password')
    .notEmpty().withMessage('Password is required'),
  
  handleValidationErrors
];

const createAdminValidation = [
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail({ gmail_remove_dots: false }),
  
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number'),
  
  body('firstName')
    .notEmpty().withMessage('First name is required')
    .trim(),
  
  body('lastName')
    .notEmpty().withMessage('Last name is required')
    .trim(),
  
  body('role')
    .optional()
    .isIn(['super_admin', 'admin', 'moderator'])
    .withMessage('Invalid role')
    .default('moderator'),
  
  handleValidationErrors
];

const updateAdminValidation = [
  body('firstName')
    .optional()
    .trim(),
  
  body('lastName')
    .optional()
    .trim(),
  
  body('role')
    .optional()
    .isIn(['super_admin', 'admin', 'moderator'])
    .withMessage('Invalid role'),
  
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be a boolean'),
  
  body()
    .custom((value, { req }) => {
      const fields = Object.keys(req.body);
      if (fields.length === 0) {
        throw new Error('At least one field must be provided for update');
      }
      return true;
    }),
  
  handleValidationErrors
];

const changePasswordValidation = [
  body('oldPassword')
    .notEmpty().withMessage('Old password is required'),
  
  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('New password must contain uppercase, lowercase, and number')
    .custom((value, { req }) => {
      if (value === req.body.oldPassword) {
        throw new Error('New password must be different from old password');
      }
      return true;
    }),
  
  handleValidationErrors
];

const forgotPasswordValidation = [
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail({ gmail_remove_dots: false }),
  
  handleValidationErrors
];

const resetPasswordValidation = [
  body('code')
    .notEmpty().withMessage('Reset code is required')
    .isLength({ min: 6, max: 6 }).withMessage('Reset code must be 6 digits')
    .matches(/^\d+$/).withMessage('Reset code must contain only digits'),
  
  body('newPassword')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('Password must contain uppercase, lowercase, and number'),
  
  handleValidationErrors
];

const moderateReviewValidation = [
  body('action')
    .notEmpty().withMessage('Action is required')
    .isIn(['hidden', 'deleted', 'approved', 'pending'])
    .withMessage('Invalid moderation action'),
  
  body('reason')
    .notEmpty().withMessage('Reason is required')
    .trim(),
  
  handleValidationErrors
];

const respondToReviewValidation = [
  body('responseText')
    .notEmpty().withMessage('Response text is required')
    .trim()
    .isLength({ min: 10, max: 500 })
    .withMessage('Response must be between 10 and 500 characters'),
  
  handleValidationErrors
];

const createProductValidation = [
  body('title')
    .notEmpty().withMessage('Title is required')
    .trim()
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  
  body('subtitle')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Subtitle cannot exceed 200 characters'),
  
  body('short_description')
    .notEmpty().withMessage('Short description is required')
    .trim()
    .isLength({ max: 500 }).withMessage('Short description cannot exceed 500 characters'),
  
  body('description')
    .notEmpty().withMessage('Description is required')
    .trim(),
  
  body('subcategory')
    .notEmpty().withMessage('Subcategory is required')
    .isMongoId().withMessage('Invalid subcategory ID'),
  
  body('variants')
    .notEmpty().withMessage('At least one variant is required')
    .custom((value) => {
      let variants;
      try {
        variants = typeof value === 'string' ? JSON.parse(value) : value;
      } catch (e) {
        throw new Error('Invalid variants format');
      }
      
      if (!Array.isArray(variants) || variants.length === 0) {
        throw new Error('At least one variant is required');
      }
      
      variants.forEach((variant, index) => {
        if (!variant.color) throw new Error(`Variant ${index + 1}: color is required`);
        if (!variant.color_name) throw new Error(`Variant ${index + 1}: color_name is required`);
        if (!variant.sku) throw new Error(`Variant ${index + 1}: SKU is required`);
        if (typeof variant.quantity !== 'number' || variant.quantity < 0) {
          throw new Error(`Variant ${index + 1}: quantity must be a non-negative number`);
        }
        if (typeof variant.price !== 'number' || variant.price <= 0) {
          throw new Error(`Variant ${index + 1}: price must be a positive number`);
        }
        if (variant.sale_price && variant.sale_price >= variant.price) {
          throw new Error(`Variant ${index + 1}: sale_price must be less than price`);
        }
      });
      
      return true;
    }),
  
  handleValidationErrors
];

const updateProductValidation = [
  body('title')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Title cannot exceed 200 characters'),
  
  body('subtitle')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Subtitle cannot exceed 200 characters'),
  
  body('short_description')
    .notEmpty().withMessage('Short description is required')
    .trim()
    .isLength({ max: 500 }).withMessage('Short description cannot exceed 500 characters'),
  
  body('description')
    .notEmpty().withMessage('Description is required')
    .trim(),
  
  body('subcategory')
    .notEmpty().withMessage('Subcategory is required')
    .isMongoId().withMessage('Invalid subcategory ID'),
  
  body('variants')
    .notEmpty().withMessage('At least one variant is required')
    .custom((value) => {
      let variants;
      try {
        variants = typeof value === 'string' ? JSON.parse(value) : value;
      } catch (e) {
        throw new Error('Invalid variants format');
      }
      
      if (!Array.isArray(variants) || variants.length === 0) {
        throw new Error('At least one variant is required');
      }
      
      variants.forEach((variant, index) => {
        if (!variant.color) throw new Error(`Variant ${index + 1}: color is required`);
        if (!variant.color_name) throw new Error(`Variant ${index + 1}: color_name is required`);
        if (!variant.sku) throw new Error(`Variant ${index + 1}: SKU is required`);
        if (typeof variant.quantity !== 'number' || variant.quantity < 0) {
          throw new Error(`Variant ${index + 1}: quantity must be a non-negative number`);
        }
        if (typeof variant.price !== 'number' || variant.price <= 0) {
          throw new Error(`Variant ${index + 1}: price must be a positive number`);
        }
        if (variant.sale_price && variant.sale_price >= variant.price) {
          throw new Error(`Variant ${index + 1}: sale_price must be less than price`);
        }
      });
      
      return true;
    }),
  
  handleValidationErrors
];

const registerAdminValidation = [
  body('email')
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail({ gmail_remove_dots: false }),
  
  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])/)
    .withMessage('Password must contain uppercase, lowercase, number, and special character'),
  
  body('confirmPassword')
    .notEmpty().withMessage('Password confirmation is required')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Passwords do not match');
      }
      return true;
    }),
  
  body('firstName')
    .notEmpty().withMessage('First name is required')
    .trim()
    .isLength({ min: 2 }).withMessage('First name must be at least 2 characters'),
  
  body('lastName')
    .notEmpty().withMessage('Last name is required')
    .trim()
    .isLength({ min: 2 }).withMessage('Last name must be at least 2 characters'),
  
  body('registrationCode')
    .notEmpty().withMessage('Registration code is required')
    .isLength({ min: 16, max: 16 }).withMessage('Registration code must be 16 characters')
    .matches(/^[A-Z0-9]+$/).withMessage('Invalid registration code format'),
  
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ 
        success: false,
        errors: errors.array().map(err => ({
          field: err.path,
          message: err.msg
        }))
      });
    }
    next();
  }
];
module.exports = {
  handleValidationErrors,
  adminLoginValidation,
  createAdminValidation,
  updateAdminValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  moderateReviewValidation,
  respondToReviewValidation,
  createProductValidation,
  updateProductValidation,
  registerAdminValidation
};