const { body, validationResult } = require("express-validator");
const ErrorResponseDTO = require("../dto/ErrorResponseDTO");

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res
      .status(400)
      .json(new ErrorResponseDTO("Validation failed", 400, errors.array()));
  }

  // Store validated data
  req.validatedData = req.body;
  next();
};

// Registration validator
const validateRegistration = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail({ gmail_remove_dots: false }),

  body("password")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage(
      "Password must contain at least one uppercase letter, one lowercase letter, and one number"
    ),
  body("isNotified")
    .optional()
    .isBoolean()
    .withMessage("isNotified must be a boolean"),
  handleValidationErrors,
];

// Login validator
const validateLogin = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail({ gmail_remove_dots: false }),

  body("password").notEmpty().withMessage("Password is required"),

  handleValidationErrors,
];

// Refresh token validator
const validateRefreshToken = [handleValidationErrors];

// Update profile validator
const validateUpdateProfile = [
  body("firstName")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("First name must be between 2 and 50 characters"),

  body("lastName")
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage("Last name must be between 2 and 50 characters"),

  body("phone")
    .optional()
    .trim()
    .matches(/^[+]?[\d\s()-]{8,20}$/)
    .withMessage("Invalid phone number format"),

  body("isNotified")
    .optional()
    .isBoolean()
    .withMessage("isNotified must be a boolean"),

  handleValidationErrors,
];

// Change password validator
const validateChangePassword = [
  body("oldPassword").notEmpty().withMessage("Old password is required"),

  body("newPassword")
    .isLength({ min: 8 })
    .withMessage("New password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage(
      "Password must contain at least one uppercase letter, one lowercase letter, and one number"
    )
    .custom((value, { req }) => value !== req.body.oldPassword)
    .withMessage("New password must be different from old password"),

  handleValidationErrors,
];

// Forgot password validator
const validateForgotPassword = [
  body("email")
    .trim()
    .isEmail()
    .withMessage("Invalid email format")
    .normalizeEmail({ gmail_remove_dots: false }),

  handleValidationErrors,
];

// Reset password validator
const validateResetPassword = [
  body("code")
    .notEmpty()
    .withMessage("Reset code is required")
    .isLength({ min: 6, max: 6 })
    .withMessage("Reset code must be 6 digits"),

  body("newPassword")
    .isLength({ min: 8 })
    .withMessage("Password must be at least 8 characters")
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage(
      "Password must contain at least one uppercase letter, one lowercase letter, and one number"
    ),

  handleValidationErrors,
];

// Verify email validator
const validateVerifyEmail = [
  body("code")
    .notEmpty()
    .withMessage("Verification code is required")
    .isLength({ min: 6, max: 6 })
    .withMessage("Verification code must be 6 digits"),

  handleValidationErrors,
];

// Address validator
const validateAddress = [
  body("firstName")
    .trim()
    .notEmpty()
    .withMessage("First name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("First name must be between 2 and 50 characters"),

  body("lastName")
    .trim()
    .notEmpty()
    .withMessage("Last name is required")
    .isLength({ min: 2, max: 50 })
    .withMessage("Last name must be between 2 and 50 characters"),

  body("phone")
    .trim()
    .notEmpty()
    .withMessage("Phone number is required")
    .matches(/^[+]?[\d\s()-]{8,20}$/)
    .withMessage("Invalid phone number format"),

  body("address")
    .trim()
    .notEmpty()
    .withMessage("Street address is required")
    .isLength({ max: 200 })
    .withMessage("Address cannot exceed 200 characters"),

  body("governorate").trim().notEmpty().withMessage("Governorate is required"),

  body("city").trim().notEmpty().withMessage("City is required"),

  body("postalCode").trim().notEmpty().withMessage("Postal code is required"),

  body("label").trim().notEmpty().withMessage("Label is required"),

  body("isDefault")
    .optional()
    .isBoolean()
    .withMessage("isDefault must be a boolean"),

  handleValidationErrors,
];

// Wishlist item validator
const validateWishlistItem = [
  body("productId")
    .notEmpty()
    .withMessage("Product ID is required")
    .isMongoId()
    .withMessage("Invalid product ID format"),

  handleValidationErrors,
];

// Wishlist product item validator
const validateWishlistProduct = [
  body("productId")
    .notEmpty()
    .withMessage("Product ID is required")
    .isMongoId()
    .withMessage("Invalid product ID format"),

  handleValidationErrors,
];

// Wishlist pack item validator
const validateWishlistPack = [
  body("packId")
    .notEmpty()
    .withMessage("Pack ID is required")
    .isMongoId()
    .withMessage("Invalid pack ID format"),

  handleValidationErrors,
];

module.exports = {
  validateRegistration,
  validateLogin,
  validateRefreshToken,
  validateUpdateProfile,
  validateChangePassword,
  validateForgotPassword,
  validateResetPassword,
  validateVerifyEmail,
  validateAddress,
  validateWishlistItem,
  validateWishlistProduct,
  validateWishlistPack,
};
