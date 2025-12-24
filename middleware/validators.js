const { body, param, validationResult, query } = require('express-validator');
const mongoose = require('mongoose');

exports.handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Erreurs de validation',
      errors: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value
      }))
    });
  }

  next();
};

exports.registerValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Le nom est requis')
    .isLength({ min: 2, max: 50 }).withMessage('Le nom doit contenir entre 2 et 50 caractères'),

  body('email')
    .trim()
    .notEmpty().withMessage('L\'email est requis')
    .isEmail().withMessage('Email invalide')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password')
    .notEmpty().withMessage('Le mot de passe est requis')
    .isLength({ min: 6 }).withMessage('Le mot de passe doit contenir au moins 6 caractères'),

  body('role')
    .optional()
    .isIn(['user', 'admin']).withMessage('Le rôle doit être "user" ou "admin"')
];

exports.loginValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('L\'email est requis')
    .isEmail().withMessage('Email invalide')
    .normalizeEmail({ gmail_remove_dots: false }),

  body('password')
    .notEmpty().withMessage('Le mot de passe est requis')
];

// ==========================================
// ✅ VALIDATEURS POUR LES PRODUITS (avec variants)
// ==========================================

exports.createProductValidator = [
  body('title')
    .trim()
    .notEmpty().withMessage('Le titre est requis')
    .isLength({ max: 200 }).withMessage('Le titre ne peut pas dépasser 200 caractères'),

  body('short_description')
    .trim()
    .notEmpty().withMessage('La description courte est requise')
    .isLength({ max: 500 }).withMessage('La description courte ne peut pas dépasser 500 caractères'),

  body('description')
    .trim()
    .notEmpty().withMessage('La description est requise'),

  // ✅ VARIANTS (remplace price, quantity, images, colors)
  body('variants')
    .notEmpty().withMessage('Au moins un variant est requis')
    .isArray({ min: 1 }).withMessage('Les variants doivent être un tableau avec au moins un élément'),

  body('variants.*.color')
    .notEmpty().withMessage('La couleur est requise pour chaque variant'),

  body('variants.*.color_name')
    .notEmpty().withMessage('Le nom de la couleur est requis pour chaque variant'),

  body('variants.*.sku')
    .notEmpty().withMessage('Le SKU est requis pour chaque variant')
    .trim(),

  body('variants.*.quantity')
    .notEmpty().withMessage('La quantité est requise pour chaque variant')
    .isInt({ min: 0 }).withMessage('La quantité doit être un entier positif'),

  body('variants.*.price')
    .notEmpty().withMessage('Le prix est requis pour chaque variant')
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),

  body('variants.*.sale_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix de vente doit être un nombre positif'),

  body('variants.*.imgs')
    .isArray({ min: 1 }).withMessage('Au moins une image par variant est requise'),

  body('variants.*.imgs.*.url')
    .notEmpty().withMessage('L\'URL de l\'image est requise'),

  body('variants.*.imgs.*.alt')
    .notEmpty().withMessage('Le texte alternatif de l\'image est requis'),

  body('variants.*.imgs.*.isPrimary')
    .optional()
    .isBoolean().withMessage('isPrimary doit être un booléen'),

  body('stock_status')
    .optional()
    .isIn(['in_stock', 'out_of_stock', 'pre_order']).withMessage('Statut de stock invalide'),

  body('is_featured')
    .optional()
    .isBoolean().withMessage('is_featured doit être un booléen'),

  body('is_best_seller')
    .optional()
    .isBoolean().withMessage('is_best_seller doit être un booléen'),

  body('is_heroProduct')
    .optional()
    .isBoolean().withMessage('is_heroProduct doit être un booléen'),

  body('subcategory')
    .optional()
    .isMongoId().withMessage('ID de sous-catégorie invalide')
];

exports.updateProductValidator = [
  body('title')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Le titre ne peut pas dépasser 200 caractères'),

  body('short_description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('La description courte ne peut pas dépasser 500 caractères'),

  // ✅ VARIANTS
  body('variants')
    .optional()
    .isArray({ min: 1 }).withMessage('Au moins un variant est requis'),

  body('variants.*.color')
    .optional()
    .notEmpty().withMessage('La couleur ne peut pas être vide'),

  body('variants.*.color_name')
    .optional()
    .notEmpty().withMessage('Le nom de la couleur ne peut pas être vide'),

  body('variants.*.sku')
    .optional()
    .trim(),

  body('variants.*.quantity')
    .optional()
    .isInt({ min: 0 }).withMessage('La quantité doit être un entier positif'),

  body('variants.*.price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),

  body('variants.*.sale_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix de vente doit être un nombre positif'),

  body('stock_status')
    .optional()
    .isIn(['in_stock', 'out_of_stock', 'pre_order']).withMessage('Statut de stock invalide'),

  body('is_featured')
    .optional()
    .isBoolean().withMessage('is_featured doit être un booléen'),

  body('is_best_seller')
    .optional()
    .isBoolean().withMessage('is_best_seller doit être un booléen'),

  body('is_heroProduct')
    .optional()
    .isBoolean().withMessage('is_heroProduct doit être un booléen'),

  body('subcategory')
    .optional()
    .isMongoId().withMessage('ID de sous-catégorie invalide')
];

exports.productIdValidator = [
  param('id')
    .isMongoId().withMessage('ID de produit invalide')
];

// ✅ NOUVEAUX VALIDATEURS POUR LES VARIANTS
exports.variantIdValidator = [
  param('id')
    .isMongoId().withMessage('ID de produit invalide'),
  param('variantId')
    .isMongoId().withMessage('ID de variant invalide')
];

exports.createVariantValidator = [
  body('color')
    .notEmpty().withMessage('La couleur est requise'),

  body('color_name')
    .notEmpty().withMessage('Le nom de la couleur est requis'),

  body('sku')
    .notEmpty().withMessage('Le SKU est requis')
    .trim(),

  body('quantity')
    .notEmpty().withMessage('La quantité est requise')
    .isInt({ min: 0 }).withMessage('La quantité doit être un entier positif'),

  body('price')
    .notEmpty().withMessage('Le prix est requis')
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),

  body('sale_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix de vente doit être un nombre positif'),

  body('imgs')
    .isArray({ min: 1 }).withMessage('Au moins une image est requise'),

  body('imgs.*.url')
    .notEmpty().withMessage('L\'URL de l\'image est requise'),

  body('imgs.*.alt')
    .notEmpty().withMessage('Le texte alternatif de l\'image est requis')
];

exports.updateVariantValidator = [
  body('color')
    .optional()
    .notEmpty().withMessage('La couleur ne peut pas être vide'),

  body('color_name')
    .optional()
    .notEmpty().withMessage('Le nom de la couleur ne peut pas être vide'),

  body('sku')
    .optional()
    .trim(),

  body('quantity')
    .optional()
    .isInt({ min: 0 }).withMessage('La quantité doit être un entier positif'),

  body('price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),

  body('sale_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix de vente doit être un nombre positif')
];

// ==========================================
// VALIDATEURS POUR LES CATÉGORIES
// ==========================================

exports.createCategoryValidator = [
  body('titre')
    .trim()
    .notEmpty().withMessage('Le titre est requis')
    .isLength({ max: 100 }).withMessage('Le titre ne peut pas dépasser 100 caractères'),

  body('image_url')
    .trim()
    .notEmpty().withMessage('L\'image est requise'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('La description ne peut pas dépasser 500 caractères'),

  body('order')
    .optional()
    .isInt({ min: 0 }).withMessage('L\'ordre doit être un entier positif'),

  body('status')
    .optional()
    .isBoolean().withMessage('Le status doit être un booléen')
];

exports.updateCategoryValidator = [
  body('titre')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Le titre ne peut pas dépasser 100 caractères'),

  body('image_url')
    .optional()
    .trim(),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('La description ne peut pas dépasser 500 caractères'),

  body('order')
    .optional()
    .isInt({ min: 0 }).withMessage('L\'ordre doit être un entier positif'),

  body('status')
    .optional()
    .isBoolean().withMessage('Le status doit être un booléen')
];

exports.categoryIdValidator = [
  param('id')
    .isMongoId().withMessage('ID de catégorie invalide')
];

// ==========================================
// VALIDATEURS POUR LES SOUS-CATÉGORIES
// ==========================================

exports.createSubCategoryValidator = [
  body('titre')
    .trim()
    .notEmpty().withMessage('Le titre est requis')
    .isLength({ max: 100 }).withMessage('Le titre ne peut pas dépasser 100 caractères'),

  body('category')
    .notEmpty().withMessage('La catégorie parente est requise')
    .isMongoId().withMessage('ID de catégorie invalide'),

  body('image_url')
    .trim()
    .notEmpty().withMessage('L\'image est requise'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('La description ne peut pas dépasser 500 caractères'),

  body('order')
    .optional()
    .isInt({ min: 0 }).withMessage('L\'ordre doit être un entier positif'),

  body('status')
    .optional()
    .isBoolean().withMessage('Le status doit être un booléen')
];

exports.updateSubCategoryValidator = [
  body('titre')
    .optional()
    .trim()
    .isLength({ max: 100 }).withMessage('Le titre ne peut pas dépasser 100 caractères'),

  body('category')
    .optional()
    .isMongoId().withMessage('ID de catégorie invalide'),

  body('image_url')
    .optional()
    .trim(),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('La description ne peut pas dépasser 500 caractères'),

  body('order')
    .optional()
    .isInt({ min: 0 }).withMessage('L\'ordre doit être un entier positif'),

  body('status')
    .optional()
    .isBoolean().withMessage('Le status doit être un booléen')
];

exports.subCategoryIdValidator = [
  param('id')
    .isMongoId().withMessage('ID de sous-catégorie invalide')
];

// ==========================================
// VALIDATEURS POUR LES PACKS
// ==========================================

exports.createPackValidator = [
  body('titre')
    .trim()
    .notEmpty().withMessage('Le titre est requis')
    .isLength({ max: 200 }).withMessage('Le titre ne peut pas dépasser 200 caractères'),

  body('products')
    .notEmpty().withMessage('Les produits sont requis')
    .isArray({ min: 1 }).withMessage('Au moins un produit est requis'),

  body('products.*.product')
    .notEmpty().withMessage('L\'ID du produit est requis')
    .isMongoId().withMessage('ID de produit invalide'),

  body('products.*.quantity')
    .optional()
    .isInt({ min: 1 }).withMessage('La quantité doit être au moins 1'),

  body('pack_price')
    .notEmpty().withMessage('Le prix du pack est requis')
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),

  body('pack_sale_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix de vente doit être un nombre positif'),

  body('pack_type')
    .optional()
    .isIn(['routine', 'bundle', 'gift_set', 'trial_kit']).withMessage('Type de pack invalide'),

  body('status')
    .optional()
    .isBoolean().withMessage('Le status doit être un booléen'),

  body('is_featured')
    .optional()
    .isBoolean().withMessage('is_featured doit être un booléen')
];

exports.updatePackValidator = [
  body('titre')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Le titre ne peut pas dépasser 200 caractères'),

  body('products')
    .optional()
    .isArray({ min: 1 }).withMessage('Au moins un produit est requis'),

  body('pack_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix doit être un nombre positif'),

  body('pack_sale_price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Le prix de vente doit être un nombre positif'),

  body('pack_type')
    .optional()
    .isIn(['routine', 'bundle', 'gift_set', 'trial_kit']).withMessage('Type de pack invalide'),

  body('status')
    .optional()
    .isBoolean().withMessage('Le status doit être un booléen'),

  body('is_featured')
    .optional()
    .isBoolean().withMessage('is_featured doit être un booléen')
];

exports.packIdValidator = [
  param('id')
    .isMongoId().withMessage('ID de pack invalide')
];

// ==========================================
// ✅ VALIDATEURS POUR LE PANIER (CART) avec variants
// ==========================================

exports.cartValidators = {
  // Ajouter un article au panier
  addItem: [
    body('item_type')
      .isIn(['product', 'pack'])
      .withMessage('Le type doit être "product" ou "pack"'),

    body('item_id')
      .notEmpty()
      .withMessage('L\'ID de l\'article est requis')
      .isMongoId()
      .withMessage('ID invalide'),

    // ✅ NOUVEAU: variant_id obligatoire pour les produits
    body('variant_id')
      .if(body('item_type').equals('product'))
      .notEmpty()
      .withMessage('Le variant_id est requis pour les produits')
      .isMongoId()
      .withMessage('ID de variant invalide'),

    body('quantity')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('La quantité doit être entre 1 et 100'),

    body('session_id')
      .optional()
      .isString()
      .trim()
  ],

  // Mettre à jour la quantité
  updateQuantity: [
    param('itemIndex')
      .isInt({ min: 0 })
      .withMessage('Index invalide'),

    body('quantity')
      .isInt({ min: 1, max: 100 })
      .withMessage('La quantité doit être entre 1 et 100')
  ],

  // Supprimer un article
  removeItem: [
    param('itemIndex')
      .isInt({ min: 0 })
      .withMessage('Index invalide')
  ],

  // Session ID pour panier anonyme
  sessionId: [
    query('session_id')
      .optional()
      .isString()
      .trim()
  ]
};