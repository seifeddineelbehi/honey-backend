/**
 * Category Validators
 * Validation middleware for category routes using express-validator
 */

const { body, param, query, validationResult } = require("express-validator");
const { ErrorResponseDTO } = require("../dto/BaseResponseDTO");

// Validation result handler middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res
      .status(400)
      .json(new ErrorResponseDTO("Validation échouée", 400, errors.array()));
  }
  next();
};

// ========== CATEGORY VALIDATORS ==========

/**
 * Validator for creating a new category
 */
const createCategoryValidator = [
  body("titre")
    .notEmpty()
    .withMessage("Le titre est requis")
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Le titre doit contenir entre 2 et 100 caractères")
    .matches(/^[a-zA-ZÀ-ÿ0-9\s\-']+$/)
    .withMessage("Le titre contient des caractères non valides"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("La description ne peut pas dépasser 500 caractères"),

  body("status")
    .optional()
    .isBoolean()
    .withMessage("Le statut doit être un booléen")
    .toBoolean(),

  body("order")
    .optional()
    .isInt({ min: 0 })
    .withMessage("L'ordre doit être un nombre entier positif")
    .toInt(),

  handleValidationErrors,
];

/**
 * Validator for updating a category
 */
const updateCategoryValidator = [
  param("id").isMongoId().withMessage("ID de catégorie invalide"),

  body("titre")
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Le titre doit contenir entre 2 et 100 caractères")
    .matches(/^[a-zA-ZÀ-ÿ0-9\s\-']+$/)
    .withMessage("Le titre contient des caractères non valides"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("La description ne peut pas dépasser 500 caractères"),

  body("status")
    .optional()
    .isBoolean()
    .withMessage("Le statut doit être un booléen")
    .toBoolean(),

  body("order")
    .optional()
    .isInt({ min: 0 })
    .withMessage("L'ordre doit être un nombre entier positif")
    .toInt(),

  body().custom((value, { req }) => {
    const allowedFields = [
      "titre",
      "image_url",
      "description",
      "status",
      "order",
    ];
    const providedFields = Object.keys(req.body);

    if (providedFields.length === 0) {
      throw new Error("Au moins un champ doit être fourni pour la mise à jour");
    }

    const invalidFields = providedFields.filter(
      (field) => !allowedFields.includes(field)
    );
    if (invalidFields.length > 0) {
      throw new Error(`Champs non autorisés: ${invalidFields.join(", ")}`);
    }

    return true;
  }),

  handleValidationErrors,
];

/**
 * Validator for category ID parameter
 */
const categoryIdValidator = [
  param("id").isMongoId().withMessage("ID de catégorie invalide"),

  handleValidationErrors,
];

/**
 * Validator for category slug parameter
 */
const categorySlugValidator = [
  param("slug")
    .notEmpty()
    .withMessage("Le slug est requis")
    .trim()
    .isSlug()
    .withMessage("Format de slug invalide")
    .isLength({ min: 2, max: 120 })
    .withMessage("Le slug doit contenir entre 2 et 120 caractères"),

  handleValidationErrors,
];

/**
 * Validator for getting all categories with filters
 */
const getCategoriesValidator = [
  query("status")
    .optional()
    .isIn(["true", "false"])
    .withMessage('Le statut doit être "true" ou "false"'),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("La limite doit être entre 1 et 100")
    .toInt(),

  handleValidationErrors,
];

/**
 * Validator for getting category products with pagination
 */
const getCategoryProductsValidator = [
  param("id").isMongoId().withMessage("ID de catégorie invalide"),

  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Le numéro de page doit être un entier positif")
    .toInt(),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("La limite doit être entre 1 et 100")
    .toInt(),

  query("sort")
    .optional()
    .isIn(["createdAt", "-createdAt", "title", "-title", "price", "-price"])
    .withMessage(
      "Tri invalide. Options valides: createdAt, -createdAt, title, -title, price, -price"
    ),

  handleValidationErrors,
];

const getCategorySlugProductsValidator = [
  param("slug").notEmpty().withMessage("Slug de catégorie invalide"),

  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("Le numéro de page doit être un entier positif")
    .toInt(),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("La limite doit être entre 1 et 100")
    .toInt(),

  query("sort")
    .optional()
    .isIn(["createdAt", "-createdAt", "title", "-title", "price", "-price"])
    .withMessage(
      "Tri invalide. Options valides: createdAt, -createdAt, title, -title, price, -price"
    ),

  handleValidationErrors,
];

module.exports = {
  handleValidationErrors,
  createCategoryValidator,
  updateCategoryValidator,
  categoryIdValidator,
  categorySlugValidator,
  getCategoriesValidator,
  getCategoryProductsValidator,
  getCategorySlugProductsValidator,
};
