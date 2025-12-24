const { body, param } = require('express-validator');
const { validationResult } = require('express-validator');
const ErrorResponseDTO = require('../dto/ErrorResponseDTO');

/**
 * Validation middleware to handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  
  if (!errors.isEmpty()) {
    const formattedErrors = errors.array().map(error => ({
      field: error.path || error.param,
      message: error.msg
    }));
    
    return res.status(400).json(
      new ErrorResponseDTO('Validation failed', 400, formattedErrors)
    );
  }
  
  // Store validated data
  req.validatedData = req.body;
  next();
};

/**
 * Validate pack creation (with image upload support)
 */
const createPackValidator = [
  body('titre')
    .trim()
    .notEmpty()
    .withMessage('Le titre est requis')
    .isLength({ max: 200 })
    .withMessage('Le titre ne peut pas dépasser 200 caractères'),
  
  body('label')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Le label ne peut pas dépasser 100 caractères'),
  
  body('short_description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('La description courte ne peut pas dépasser 500 caractères'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('La description ne peut pas dépasser 5000 caractères'),
  
  // Products validation
  body('products')
    .notEmpty()
    .withMessage('Au moins un produit est requis')
    .custom((value) => {
      try {
        const products = typeof value === 'string' ? JSON.parse(value) : value;
        if (!Array.isArray(products) || products.length === 0) {
          throw new Error('products doit être un tableau avec au moins un produit');
        }
        return true;
      } catch (e) {
        throw new Error('Format de products invalide');
      }
    }),
  
  body('pack_price')
    .notEmpty()
    .withMessage('Le prix du pack est requis')
    .isFloat({ min: 0 })
    .withMessage('Le prix du pack doit être un nombre positif'),
  
  body('pack_sale_price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Le prix de vente du pack doit être un nombre positif')
    .custom((value, { req }) => {
      if (value && parseFloat(value) >= parseFloat(req.body.pack_price)) {
        throw new Error('Le prix de vente doit être inférieur au prix normal');
      }
      return true;
    }),
  
  body('pack_type')
    .optional()
    .isIn(['routine', 'bundle', 'gift_set', 'trial_kit'])
    .withMessage('Type de pack invalide'),
  
  body('status')
    .optional()
    .isBoolean()
    .withMessage('status doit être un booléen')
    .customSanitizer(value => {
      if (value === 'true') return true;
      if (value === 'false') return false;
      return value;
    }),
  
  body('is_featured')
    .optional()
    .isBoolean()
    .withMessage('is_featured doit être un booléen')
    .customSanitizer(value => {
      if (value === 'true') return true;
      if (value === 'false') return false;
      return value;
    }),
  
  body('stock_status')
    .optional()
    .isIn(['in_stock', 'out_of_stock', 'limited_stock'])
    .withMessage('Statut de stock invalide'),
  
  body('quantity_available')
    .optional()
    .isInt({ min: 0 })
    .withMessage('La quantité disponible doit être un nombre entier positif'),
  
  body('category')
    .optional()
    .isMongoId()
    .withMessage('L\'ID de la catégorie doit être valide'),
  
  body('tags')
    .optional()
    .custom((value) => {
      try {
        const tags = typeof value === 'string' ? JSON.parse(value) : value;
        if (!Array.isArray(tags)) {
          throw new Error('tags doit être un tableau');
        }
        return true;
      } catch (e) {
        throw new Error('Format de tags invalide');
      }
    }),
  
  handleValidationErrors
];

/**
 * Validate pack update (with image upload support)
 */
const updatePackValidator = [
  param('id')
    .isMongoId()
    .withMessage('ID de pack invalide'),
  
  body('titre')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Le titre ne peut pas être vide')
    .isLength({ max: 200 })
    .withMessage('Le titre ne peut pas dépasser 200 caractères'),
  
  body('label')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Le label ne peut pas dépasser 100 caractères'),
  
  body('short_description')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('La description courte ne peut pas dépasser 500 caractères'),
  
  body('description')
    .optional()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('La description ne peut pas dépasser 5000 caractères'),
  
  body('products')
    .optional()
    .custom((value) => {
      try {
        const products = typeof value === 'string' ? JSON.parse(value) : value;
        if (!Array.isArray(products) || products.length === 0) {
          throw new Error('products doit être un tableau avec au moins un produit');
        }
        return true;
      } catch (e) {
        throw new Error('Format de products invalide');
      }
    }),
  
  body('pack_price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Le prix du pack doit être un nombre positif'),
  
  body('pack_sale_price')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Le prix de vente du pack doit être un nombre positif')
    .custom((value, { req }) => {
      if (value && req.body.pack_price && parseFloat(value) >= parseFloat(req.body.pack_price)) {
        throw new Error('Le prix de vente doit être inférieur au prix normal');
      }
      return true;
    }),
  
  body('pack_type')
    .optional()
    .isIn(['routine', 'bundle', 'gift_set', 'trial_kit'])
    .withMessage('Type de pack invalide'),
  
  body('status')
    .optional()
    .customSanitizer(value => {
      if (value === 'true') return true;
      if (value === 'false') return false;
      return value;
    })
    .isBoolean()
    .withMessage('status doit être un booléen'),
  
  body('is_featured')
    .optional()
    .customSanitizer(value => {
      if (value === 'true') return true;
      if (value === 'false') return false;
      return value;
    })
    .isBoolean()
    .withMessage('is_featured doit être un booléen'),
  
  body('stock_status')
    .optional()
    .isIn(['in_stock', 'out_of_stock', 'limited_stock'])
    .withMessage('Statut de stock invalide'),
  
  body('quantity_available')
    .optional()
    .isInt({ min: 0 })
    .withMessage('La quantité disponible doit être un nombre entier positif'),
  
  body('category')
    .optional()
    .isMongoId()
    .withMessage('L\'ID de la catégorie doit être valide'),
  
  body('tags')
    .optional()
    .custom((value) => {
      try {
        const tags = typeof value === 'string' ? JSON.parse(value) : value;
        if (!Array.isArray(tags)) {
          throw new Error('tags doit être un tableau');
        }
        return true;
      } catch (e) {
        throw new Error('Format de tags invalide');
      }
    }),
  
  body('deletedImages')
    .optional()
    .custom((value) => {
      try {
        const images = typeof value === 'string' ? JSON.parse(value) : value;
        if (!Array.isArray(images)) {
          throw new Error('deletedImages doit être un tableau');
        }
        return true;
      } catch (e) {
        throw new Error('Format de deletedImages invalide');
      }
    }),
  
  handleValidationErrors
];

/**
 * Validate pack ID
 */
const packIdValidator = [
  param('id')
    .isMongoId()
    .withMessage('ID de pack invalide'),
  
  handleValidationErrors
];

module.exports = {
  createPackValidator,
  updatePackValidator,
  packIdValidator
};