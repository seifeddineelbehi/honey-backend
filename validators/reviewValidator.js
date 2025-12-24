const { body, validationResult } = require("express-validator");

// Validation result handler middleware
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

// ========== REVIEW VALIDATION SCHEMAS ==========

const createReviewValidation = [
  // Must have either productId or packId, but not both
  body().custom((value, { req }) => {
    const hasProductId = req.body.productId;
    const hasPackId = req.body.packId;

    if (!hasProductId && !hasPackId) {
      throw new Error("Either productId or packId is required");
    }

    if (hasProductId && hasPackId) {
      throw new Error("Cannot review both product and pack at the same time");
    }

    return true;
  }),

  body("productId")
    .optional()
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage("Invalid product ID format"),

  body("packId")
    .optional()
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage("Invalid pack ID format"),

  body("rating")
    .notEmpty()
    .withMessage("Rating is required")
    .isInt({ min: 1, max: 5 })
    .withMessage("Rating must be between 1 and 5"),

  body("comment")
    .notEmpty()
    .withMessage("Comment is required")
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage("Comment must be between 10 and 1000 characters"),

  body("image")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Image alt text cannot exceed 200 characters")
    .default("Image de l'avis"),

  body("isVerifiedPurchase")
    .optional()
    .isBoolean()
    .withMessage("isVerifiedPurchase must be a boolean")
    .default(false),

  handleValidationErrors,
];

const updateReviewValidation = [
  body("rating")
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage("Rating must be between 1 and 5"),

  body("comment")
    .optional()
    .trim()
    .isLength({ min: 10, max: 1000 })
    .withMessage("Comment must be between 10 and 1000 characters"),

  body("image")
    .optional()
    .trim()
    .isLength({ max: 200 })
    .withMessage("Image alt text cannot exceed 200 characters"),

  body("removeImage")
    .optional()
    .isIn(["true", "false"])
    .withMessage("removeImage must be 'true' or 'false'"),

  body().custom((value, { req }) => {
    const fields = Object.keys(req.body);
    const hasFile = req.file !== undefined;

    if (fields.length === 0 && !hasFile) {
      throw new Error("At least one field must be provided for update");
    }
    return true;
  }),

  handleValidationErrors,
];

const flagReviewValidation = [
  body("reason")
    .notEmpty()
    .withMessage("Reason is required")
    .isIn([
      "inappropriate_language",
      "spam",
      "fake_review",
      "offensive_content",
      "other",
    ])
    .withMessage("Invalid flag reason"),

  body("details")
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage("Details cannot exceed 500 characters"),

  handleValidationErrors,
];

module.exports = {
  handleValidationErrors,
  createReviewValidation,
  updateReviewValidation,
  flagReviewValidation,
};
