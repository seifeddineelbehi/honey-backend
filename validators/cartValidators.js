const { body, param, query, validationResult } = require("express-validator");

/**
 * Middleware to handle validation errors
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((err) => ({
        field: err.path || err.param,
        message: err.msg,
        value: err.value,
      })),
    });
  }
  next();
};

/**
 * Validators for cart operations
 * UPDATED: Removed variant_id validation for products
 */
const cartValidators = {
  /**
   * Validate session_id query parameter
   */
  sessionId: [
    query("session_id")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 10, max: 100 })
      .withMessage("Session ID must be between 10 and 100 characters"),
    handleValidationErrors,
  ],

  /**
   * Validate add item to cart
   * UPDATED: No variant_id validation
   */
  addItem: [
    body("item_type")
      .notEmpty()
      .withMessage("Item type is required")
      .isIn(["product", "pack"])
      .withMessage('Item type must be either "product" or "pack"'),

    body("item_id")
      .notEmpty()
      .withMessage("Item ID is required")
      .isMongoId()
      .withMessage("Item ID must be a valid MongoDB ObjectId"),

    // ❌ REMOVED: variant_id validation

    body("quantity")
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage("Quantity must be between 1 and 100"),

    body("session_id")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 10, max: 100 })
      .withMessage("Session ID must be between 10 and 100 characters"),

    handleValidationErrors,
  ],

  /**
   * Validate update quantity
   */
  updateQuantity: [
    param("itemIndex")
      .notEmpty()
      .withMessage("Item index is required")
      .isInt({ min: 0 })
      .withMessage("Item index must be a non-negative integer"),

    body("quantity")
      .notEmpty()
      .withMessage("Quantity is required")
      .isInt({ min: 1, max: 100 })
      .withMessage("Quantity must be between 1 and 100"),

    query("session_id")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 10, max: 100 })
      .withMessage("Session ID must be between 10 and 100 characters"),

    handleValidationErrors,
  ],

  /**
   * Validate remove item
   * UPDATED: No variant_id validation
   */
  removeItem: [
    body("item_type")
      .notEmpty()
      .withMessage("Item type is required")
      .isIn(["product", "pack"])
      .withMessage('Item type must be either "product" or "pack"'),

    body("item_id")
      .notEmpty()
      .withMessage("Item ID is required")
      .isMongoId()
      .withMessage("Item ID must be a valid MongoDB ObjectId"),

    // ❌ REMOVED: variant_id validation

    body("session_id")
      .optional()
      .isString()
      .trim()
      .isLength({ min: 10, max: 100 })
      .withMessage("Session ID must be between 10 and 100 characters"),

    handleValidationErrors,
  ],

  /**
   * Validate check cart request
   * UPDATED: variant_id is now optional (not required)
   */
  checkCart: [
    body("ids")
      .notEmpty()
      .withMessage("IDs array is required")
      .isArray({ min: 1 })
      .withMessage("IDs must be a non-empty array"),

    body("ids.*.id")
      .notEmpty()
      .withMessage("Each item must have an ID")
      .isMongoId()
      .withMessage("Each ID must be a valid MongoDB ObjectId"),

    body("ids.*.type")
      .notEmpty()
      .withMessage("Each item must have a type")
      .isIn(["product", "pack"])
      .withMessage('Type must be either "product" or "pack"'),

    // ❌ REMOVED: variant_id validation (not needed for honey products)

    handleValidationErrors,
  ],

  /**
   * Validate merge guest cart request
   * UPDATED: variant_id is now optional
   */
  mergeGuestCart: [
    body("guest_cart_items")
      .notEmpty()
      .withMessage("Guest cart items are required")
      .isArray()
      .withMessage("Guest cart items must be an array"),

    body("guest_cart_items.*.item_type")
      .notEmpty()
      .withMessage("Each item must have an item_type")
      .isIn(["product", "pack"])
      .withMessage('Item type must be either "product" or "pack"'),

    body("guest_cart_items.*.item_id")
      .notEmpty()
      .withMessage("Each item must have an item_id")
      .isMongoId()
      .withMessage("Item ID must be a valid MongoDB ObjectId"),

    // ❌ REMOVED: variant_id validation

    body("guest_cart_items.*.quantity")
      .notEmpty()
      .withMessage("Each item must have a quantity")
      .isInt({ min: 1 })
      .withMessage("Quantity must be a positive integer"),

    handleValidationErrors,
  ],
};

module.exports = {
  cartValidators,
  handleValidationErrors,
};
