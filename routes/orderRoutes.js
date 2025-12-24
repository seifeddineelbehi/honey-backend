const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const orderValidator = require("../validators/orderValidator");
const passport = require("passport");
require("../config/passport");
const { protect, optionalAuth } = require("../middleware/auth");
// Middleware for authentication
const authenticate = passport.authenticate("jwt", { session: false });
const {
  authenticateAdmin,
  requireSuperAdmin,
  checkPermission,
} = require("../middleware/adminAuthMiddleware");

// ========== PUBLIC/OPTIONAL AUTH ROUTES ==========

// Create order (works for both authenticated and anonymous users)
router.post(
  "/",
  optionalAuth,
  orderValidator.validateCreateOrder,
  orderController.createOrder
);

// Get order by number (for order tracking)
router.get("/track/:orderNumber", protect, orderController.getOrderByNumber);

// ========== PROTECTED ROUTES (REQUIRE AUTHENTICATION) ==========

// Get user's orders
router.get("/my-orders", protect, orderController.getUserOrders);

// Get specific order by ID
router.get("/:orderId", protect, orderController.getOrderById);

// Cancel order
router.post(
  "/:orderId/cancel",
  protect,
  orderValidator.validateCancelOrder,
  orderController.cancelOrder
);

// Get user's order statistics
router.get("/stats/me", protect, orderController.getUserOrderStats);

module.exports = router;
