const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const userValidator = require("../validators/userValidator");
const passport = require("../config/passport");
const rateLimit = require("express-rate-limit");
const { protect } = require("../middleware/auth");
// Rate limiter for registration
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 registration attempts per hour
  message: {
    success: false,
    error: "Too many registration attempts, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for login
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 50, // 5 login attempts per 15 minutes
  message: {
    success: false,
    error: "Too many login attempts, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiter for forgot password
const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 forgot password requests per hour
  message: {
    success: false,
    error: "Too many password reset requests, please try again later",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// ========== PUBLIC ROUTES ==========

// Authentication
router.post(
  "/register",
  registerLimiter,
  userValidator.validateRegistration,
  userController.register
);

router.post(
  "/login",
  loginLimiter,
  userValidator.validateLogin,
  userController.login
);

router.post(
  "/refresh-token",
  userValidator.validateRefreshToken,
  userController.refreshToken
);

router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  userValidator.validateForgotPassword,
  userController.forgotPassword
);

router.post(
  "/reset-password",
  userValidator.validateResetPassword,
  userController.resetPassword
);

router.post(
  "/verify-email",
  userValidator.validateVerifyEmail,
  userController.verifyEmail
);

// ========== PROTECTED ROUTES (REQUIRE AUTHENTICATION) ==========

// Logout
router.post("/logout", protect, userController.logout);

router.post("/logout-all", protect, userController.logoutAll);

// Profile Management
router.get("/profile", protect, userController.getProfile);

router.patch(
  "/profile",
  protect,
  userValidator.validateUpdateProfile,
  userController.updateProfile
);

router.post(
  "/change-password",
  protect,
  userValidator.validateChangePassword,
  userController.changePassword
);

// router.post(
//   '/resend-verification',
//   protect,
//   userController.resendVerificationEmail
// );

// Address Management
router.get("/addresses", protect, userController.getAddresses);

router.post(
  "/addresses",
  protect,
  userValidator.validateAddress,
  userController.addAddress
);

router.patch(
  "/addresses/:addressId",
  protect,
  userValidator.validateAddress,
  userController.updateAddress
);

router.delete("/addresses/:addressId", protect, userController.deleteAddress);

router.put(
  "/addresses/:addressId/default",
  protect,
  userController.setDefaultAddress
);

// Get wishlist
router.get("/wishlist", protect, userController.getWishlist);

// Add product to wishlist
router.post(
  "/wishlist/product",
  protect,
  userValidator.validateWishlistProduct,
  userController.addProductToWishlist
);

// Add pack to wishlist
router.post(
  "/wishlist/pack",
  protect,
  userValidator.validateWishlistPack,
  userController.addPackToWishlist
);

// Remove product from wishlist
router.delete(
  "/wishlist/product/:productId",
  protect,
  userController.removeProductFromWishlist
);

// Remove pack from wishlist
router.delete(
  "/wishlist/pack/:packId",
  protect,
  userController.removePackFromWishlist
);

// Clear entire wishlist
router.delete("/wishlist", protect, userController.clearWishlist);

// Keep old route for backward compatibility
router.post(
  "/wishlist",
  protect,
  userValidator.validateWishlistProduct, // Assumes product by default
  userController.addToWishlist
);

router.delete(
  "/wishlist/:productId/:variantId",
  protect,
  userController.removeFromWishlist
);
// Session Management
router.get("/sessions", protect, userController.getActiveSessions);

module.exports = router;
