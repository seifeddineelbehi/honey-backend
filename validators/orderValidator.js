const { body, param, query, validationResult } = require("express-validator");

// Statuts de commande valides
const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

// Méthodes de paiement valides
const PAYMENT_METHODS = ["cash_on_delivery"];

// Types d'items valides
const ITEM_TYPES = ["product", "pack"];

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
const shippingAddressRules = [
  body("shippingAddress.firstName")
    .trim()
    .notEmpty()
    .withMessage("Le prénom est requis")
    .isLength({ min: 2, max: 100 })
    .withMessage("Le prénom doit contenir entre 2 et 100 caractères"),

  body("shippingAddress.lastName")
    .trim()
    .notEmpty()
    .withMessage("Le nom est requis")
    .isLength({ min: 2, max: 100 })
    .withMessage("Le nom doit contenir entre 2 et 100 caractères"),

  body("shippingAddress.phone")
    .trim()
    .notEmpty()
    .withMessage("Le numéro de téléphone est requis")
    .matches(/^[+]?[\d\s()-]{8,20}$/)
    .withMessage("Veuillez fournir un numéro de téléphone valide"),

  body("shippingAddress.address")
    .trim()
    .notEmpty()
    .withMessage("L'adresse est requise")
    .isLength({ min: 5, max: 200 })
    .withMessage("L'adresse doit contenir entre 5 et 200 caractères"),

  body("shippingAddress.city")
    .trim()
    .notEmpty()
    .withMessage("La ville est requise")
    .isLength({ min: 2, max: 100 })
    .withMessage("La ville doit contenir entre 2 et 100 caractères"),

  body("shippingAddress.governorate")
    .trim()
    .notEmpty()
    .withMessage("Le gouvernorat est requis")
    .isLength({ min: 2, max: 100 })
    .withMessage("Le gouvernorat doit contenir entre 2 et 100 caractères"),

  body("shippingAddress.postalCode")
    .trim()
    .notEmpty()
    .withMessage("Le code postal est requis")
    .isLength({ min: 4, max: 20 })
    .withMessage("Le code postal doit contenir entre 4 et 20 caractères"),

  body("shippingAddress.label")
    .trim()
    .notEmpty()
    .withMessage("Le label est requis")
    .isLength({ min: 3, max: 20 })
    .withMessage("Le label doit contenir entre 3 et 20 caractères"),
];

// Valider la création d'une commande
// UPDATED: Removed variantId validation
const validateCreateOrder = [
  body("items")
    .isArray({ min: 1 })
    .withMessage("Au moins un article est requis"),

  body("items.*.itemType")
    .trim()
    .notEmpty()
    .withMessage("Le type d'item est requis")
    .isIn(ITEM_TYPES)
    .withMessage(`Le type d'item doit être: ${ITEM_TYPES.join(", ")}`),

  // Validation pour les produits (NO MORE VARIANT VALIDATION)
  body("items.*.productId")
    .if(body("items.*.itemType").equals("product"))
    .trim()
    .notEmpty()
    .withMessage("L'ID du produit est requis pour les items de type produit")
    .isMongoId()
    .withMessage("Format d'ID de produit invalide"),

  // ❌ REMOVED: variantId validation

  // Validation pour les packs
  body("items.*.packId")
    .if(body("items.*.itemType").equals("pack"))
    .trim()
    .notEmpty()
    .withMessage("L'ID du pack est requis pour les items de type pack")
    .isMongoId()
    .withMessage("Format d'ID de pack invalide"),

  body("items.*.quantity")
    .isInt({ min: 1, max: 1000 })
    .withMessage("La quantité doit être entre 1 et 1000"),

  ...shippingAddressRules,

  body("paymentMethod")
    .optional()
    .trim()
    .isIn(PAYMENT_METHODS)
    .withMessage(
      `La méthode de paiement doit être l'une des suivantes: ${PAYMENT_METHODS.join(
        ", "
      )}`
    ),

  body("customerEmail")
    .optional({ values: "falsy" })
    .trim()
    .toLowerCase()
    .isEmail()
    .withMessage("Veuillez fournir une adresse email valide"),

  body("customerPhone")
    .optional({ values: "falsy" })
    .trim()
    .matches(/^[+]?[\d\s()-]{8,20}$/)
    .withMessage("Veuillez fournir un numéro de téléphone valide"),

  body("notes")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 500 })
    .withMessage("Les notes ne peuvent pas dépasser 500 caractères"),

  body("shippingCost")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Les frais de livraison doivent être un nombre positif"),

  body("discount")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("La réduction doit être un nombre positif"),

  handleValidationErrors,
];

// Valider la mise à jour du statut de commande
const validateUpdateOrderStatus = [
  param("orderId")
    .trim()
    .notEmpty()
    .withMessage("L'ID de la commande est requis")
    .isMongoId()
    .withMessage("Format d'ID de commande invalide"),

  body("status")
    .trim()
    .notEmpty()
    .withMessage("Le statut est requis")
    .isIn(ORDER_STATUSES)
    .withMessage(
      `Le statut doit être l'un des suivants: ${ORDER_STATUSES.join(", ")}`
    ),

  handleValidationErrors,
];

// Valider l'annulation d'une commande
const validateCancelOrder = [
  param("orderId")
    .trim()
    .notEmpty()
    .withMessage("L'ID de la commande est requis")
    .isMongoId()
    .withMessage("Format d'ID de commande invalide"),

  body("reason")
    .optional({ values: "falsy" })
    .trim()
    .isLength({ max: 500 })
    .withMessage("La raison d'annulation ne peut pas dépasser 500 caractères"),

  handleValidationErrors,
];

// Valider la recherche de commandes
const validateSearchOrders = [
  query("status")
    .optional()
    .trim()
    .isIn(ORDER_STATUSES)
    .withMessage(
      `Le statut doit être l'un des suivants: ${ORDER_STATUSES.join(", ")}`
    ),

  query("orderNumber").optional().trim(),

  query("startDate")
    .optional()
    .isISO8601()
    .withMessage("La date de début doit être au format ISO8601"),

  query("endDate")
    .optional()
    .isISO8601()
    .withMessage("La date de fin doit être au format ISO8601"),

  query("page")
    .optional()
    .isInt({ min: 1 })
    .withMessage("La page doit être un nombre entier positif"),

  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("La limite doit être entre 1 et 100"),

  handleValidationErrors,
];

// Valider l'obtention d'une commande par ID
const validateGetOrderById = [
  param("orderId")
    .trim()
    .notEmpty()
    .withMessage("L'ID de la commande est requis")
    .isMongoId()
    .withMessage("Format d'ID de commande invalide"),

  handleValidationErrors,
];

// Valider l'obtention d'une commande par numéro
const validateGetOrderByNumber = [
  param("orderNumber")
    .trim()
    .notEmpty()
    .withMessage("Le numéro de commande est requis")
    .matches(/^ORD-\d{4}-\d{6}$/)
    .withMessage("Format de numéro de commande invalide (ex: ORD-2511-000001)"),

  handleValidationErrors,
];

module.exports = {
  validateCreateOrder,
  validateUpdateOrderStatus,
  validateCancelOrder,
  validateSearchOrders,
  validateGetOrderById,
  validateGetOrderByNumber,
};
