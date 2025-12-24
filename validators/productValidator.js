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

// ========== HONEY PRODUCT VALIDATION ==========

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
  
  // Honey attributes validation
  body('honey_attributes')
    .notEmpty().withMessage('Honey attributes are required')
    .custom((value) => {
      let attributes;
      try {
        attributes = typeof value === 'string' ? JSON.parse(value) : value;
      } catch (e) {
        throw new Error('Invalid honey_attributes format');
      }
      
      if (!attributes.nectar_source) {
        throw new Error('Nectar source is required');
      }
      
      if (!attributes.color) {
        throw new Error('Color is required');
      }
      
      if (attributes.health_benefits && !Array.isArray(attributes.health_benefits)) {
        throw new Error('Health benefits must be an array');
      }
      
      return true;
    }),
  
  // Product details
  body('volume')
    .notEmpty().withMessage('Volume is required')
    .trim(),
  
  body('sku')
    .notEmpty().withMessage('SKU is required')
    .trim(),
  
  body('quantity')
    .notEmpty().withMessage('Quantity is required')
    .isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
  
  body('price')
    .notEmpty().withMessage('Price is required')
    .isFloat({ min: 0.01 }).withMessage('Price must be greater than 0'),
  
  body('sale_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Sale price must be a positive number')
    .custom((value, { req }) => {
      const price = parseFloat(req.body.price);
      if (value && parseFloat(value) >= price) {
        throw new Error('Sale price must be less than regular price');
      }
      return true;
    }),
  
  // Multiple subcategories validation
  body('subcategories')
    .notEmpty().withMessage('At least one subcategory is required')
    .custom((value) => {
      let subcategories;
      try {
        subcategories = typeof value === 'string' ? JSON.parse(value) : value;
      } catch (e) {
        throw new Error('Invalid subcategories format');
      }
      
      if (!Array.isArray(subcategories) || subcategories.length === 0) {
        throw new Error('At least one subcategory is required');
      }
      
      // Validate each subcategory ID format
      subcategories.forEach((subId, index) => {
        if (!subId || typeof subId !== 'string' || subId.length !== 24) {
          throw new Error(`Invalid subcategory ID at index ${index}`);
        }
      });
      
      return true;
    }),
  
  // Optional fields
  body('is_organic')
    .optional()
    .isBoolean().withMessage('is_organic must be a boolean'),
  
  body('is_raw')
    .optional()
    .isBoolean().withMessage('is_raw must be a boolean'),
  
  body('origin_country')
    .optional()
    .trim(),
  
  body('origin_region')
    .optional()
    .trim(),
  
  body('certifications')
    .optional()
    .custom((value) => {
      if (value) {
        const certs = typeof value === 'string' ? JSON.parse(value) : value;
        if (!Array.isArray(certs)) {
          throw new Error('Certifications must be an array');
        }
      }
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
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Short description cannot exceed 500 characters'),
  
  body('description')
    .optional()
    .trim(),
  
  // Honey attributes validation (optional on update)
  body('honey_attributes')
    .optional()
    .custom((value) => {
      let attributes;
      try {
        attributes = typeof value === 'string' ? JSON.parse(value) : value;
      } catch (e) {
        throw new Error('Invalid honey_attributes format');
      }
      
      if (attributes.health_benefits && !Array.isArray(attributes.health_benefits)) {
        throw new Error('Health benefits must be an array');
      }
      
      return true;
    }),
  
  // Product details
  body('volume')
    .optional()
    .trim(),
  
  body('sku')
    .optional()
    .trim(),
  
  body('quantity')
    .optional()
    .isInt({ min: 0 }).withMessage('Quantity must be a non-negative integer'),
  
  body('price')
    .optional()
    .isFloat({ min: 0.01 }).withMessage('Price must be greater than 0'),
  
  body('sale_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Sale price must be a positive number'),
  
  // Multiple subcategories validation
  body('subcategories')
    .optional()
    .custom((value) => {
      if (value) {
        let subcategories;
        try {
          subcategories = typeof value === 'string' ? JSON.parse(value) : value;
        } catch (e) {
          throw new Error('Invalid subcategories format');
        }
        
        if (!Array.isArray(subcategories) || subcategories.length === 0) {
          throw new Error('At least one subcategory is required');
        }
        
        // Validate each subcategory ID format
        subcategories.forEach((subId, index) => {
          if (!subId || typeof subId !== 'string' || subId.length !== 24) {
            throw new Error(`Invalid subcategory ID at index ${index}`);
          }
        });
      }
      
      return true;
    }),
  
  // Optional fields
  body('is_organic')
    .optional()
    .isBoolean().withMessage('is_organic must be a boolean'),
  
  body('is_raw')
    .optional()
    .isBoolean().withMessage('is_raw must be a boolean'),
  
  body('origin_country')
    .optional()
    .trim(),
  
  body('origin_region')
    .optional()
    .trim(),
  
  body('certifications')
    .optional()
    .custom((value) => {
      if (value) {
        const certs = typeof value === 'string' ? JSON.parse(value) : value;
        if (!Array.isArray(certs)) {
          throw new Error('Certifications must be an array');
        }
      }
      return true;
    }),
  
  handleValidationErrors
];

module.exports = {
  createProductValidation,
  updateProductValidation,
  handleValidationErrors
};
