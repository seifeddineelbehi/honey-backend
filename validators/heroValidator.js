const { body, param, query, validationResult } = require("express-validator");

// Middleware pour gérer les erreurs de validation
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  req.validatedData = req.body;
  next();
};

// Règles de validation pour l'adresse de livraison
const createHeroValidator = [
  body("titre")
    .trim()
    .notEmpty()
    .withMessage("Le titre est requis")
    .isLength({ max: 100 })
    .withMessage("Le titre ne peut pas dépasser 100 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("La description ne peut pas dépasser 500 caractères"),

  body("button_text")
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage("Le texte du bouton ne peut pas dépasser 50 caractères"),

  body("slug")
    .trim()
    .isLength({ max: 50 })
    .withMessage("Le slug ne peut pas dépasser 50 caractères"),

  body("is_active")
    .optional()
    .isBoolean()
    .withMessage("is_active doit être un booléen"),
  handleValidationErrors,
];

// Valider la création d'une commande
const updateHeroValidator = [
  param("id").isMongoId().withMessage("ID invalide"),

  body("titre")
    .optional()
    .trim()
    .notEmpty()
    .withMessage("Le titre ne peut pas être vide")
    .isLength({ max: 100 })
    .withMessage("Le titre ne peut pas dépasser 100 caractères"),

  body("description")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("La description ne peut pas dépasser 500 caractères"),

  body("button_text")
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage("Le texte du bouton ne peut pas dépasser 50 caractères"),

  body("slug")
    .trim()
    .isLength({ max: 50 })
    .withMessage("Le slug ne peut pas dépasser 50 caractères"),

  body("is_active")
    .optional()
    .isBoolean()
    .withMessage("is_active doit être un booléen"),

  handleValidationErrors,
];

// Valider la mise à jour du statut de commande
const deleteHeroValidator = [
  param("id").isMongoId().withMessage("ID invalide"),
  handleValidationErrors,
];

// Valider l'annulation d'une commande
const getHeroValidator = [
  param("id").isMongoId().withMessage("ID invalide"),

  handleValidationErrors,
];

// Valider l'annulation d'une commande
const setActiveValidator = [
  param("id").isMongoId().withMessage("ID invalide"),

  handleValidationErrors,
];

module.exports = {
  createHeroValidator,
  updateHeroValidator,
  deleteHeroValidator,
  getHeroValidator,
  setActiveValidator,
};
