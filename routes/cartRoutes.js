const express = require("express");
const router = express.Router();
const cartController = require("../controllers/cartController");
const { cartValidators } = require("../validators/cartValidators");
const { optionalAuth, protect } = require("../middleware/auth");

/**
 * PUBLIC ROUTES (No authentication required)
 */

/**
 * @route   POST /api/cart/check
 * @desc    Check cart items and get full details with recommendations
 * @access  Public (no authentication required)
 */
router.post("/check", cartValidators.checkCart, cartController.checkCart);

/**
 * OPTIONAL AUTH ROUTES (Work with or without authentication)
 */

// Apply optional authentication to these routes
router.use(optionalAuth);

/**
 * @route   GET /api/cart/verify
 * @desc    Verify cart items availability and stock
 * @access  Public (optional auth)
 */
router.get("/verify", cartValidators.sessionId, cartController.verifyCart);

/**
 * @route   GET /api/cart
 * @desc    Get current cart
 * @access  Public (optional auth)
 */
router.get("/", protect, cartController.getCart);

/**
 * PROTECTED ROUTES (Require authentication)
 */

/**
 * @route   POST /api/cart/merge
 * @desc    Merge guest cart with user cart after login/registration
 * @access  Protected (requires authentication)
 */
router.post(
  "/merge",
  protect,
  cartValidators.mergeGuestCart,
  cartController.mergeGuestCart
);

/**
 * @route   POST /api/cart/items
 * @desc    Add item to cart
 * @access  Protected (requires authentication)
 */
router.post("/items", protect, cartValidators.addItem, cartController.addItem);

/**
 * @route   PUT /api/cart/items/:itemIndex
 * @desc    Update item quantity
 * @access  Protected (requires authentication)
 */
router.put(
  "/items/:itemIndex",
  protect,
  cartValidators.updateQuantity,
  cartController.updateQuantity
);

/**
 * @route   DELETE /api/cart/items
 * @desc    Remove item from cart
 * @access  Protected (requires authentication)
 */
router.delete("/items", protect, cartController.removeItem);

/**
 * @route   DELETE /api/cart
 * @desc    Clear cart
 * @access  Protected (requires authentication)
 */
router.delete("/", protect, cartValidators.sessionId, cartController.clearCart);

module.exports = router;
