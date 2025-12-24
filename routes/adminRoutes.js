const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const {
  authenticateAdmin,
  requireSuperAdmin,
  checkPermission,
} = require("../middleware/adminAuthMiddleware");
const {
  adminLoginValidation,
  createAdminValidation,
  updateAdminValidation,
  changePasswordValidation,
  forgotPasswordValidation,
  resetPasswordValidation,
  moderateReviewValidation,
  respondToReviewValidation,
  createProductValidation,
  updateProductValidation,
  registerAdminValidation,
} = require("../validators/adminValidator");
const orderValidator = require("../validators/orderValidator");

const {
  createCategoryValidator,
  updateCategoryValidator,
  categoryIdValidator,
} = require("../validators/categoryValidator");

const {
  createSubCategoryValidator,
  updateSubCategoryValidator,
  subCategoryIdValidator,
} = require("../validators/subCategoryValidator");

const {
  createHeroValidator,
  updateHeroValidator,
  deleteHeroValidator,
  setActiveValidator,
} = require("../validators/heroValidator");

const {
  createPackValidator,
  updatePackValidator,
  packIdValidator,
} = require("../validators/packValidator");
const {
  upload,
  uploadAny,
  uploadSingle,
  resizeImages,
  deleteImages,
  handleUploadError,
} = require("../middleware/upload");

// ========== AUTHENTICATION ROUTES (No Auth Required) ==========
router.post(
  "/register",
  registerAdminValidation,
  adminController.registerAdmin
);

// POST /admin/login - Admin login
router.post("/login", adminLoginValidation, adminController.login);

// POST /admin/refresh-token - Refresh access token
router.post("/refresh-token", adminController.refreshToken);

// POST /admin/forgot-password - Request password reset
router.post(
  "/forgot-password",
  forgotPasswordValidation,
  adminController.forgotPassword
);

// POST /admin/reset-password - Reset password with code
router.post(
  "/reset-password",
  resetPasswordValidation,
  adminController.resetPassword
);

// ========== AUTHENTICATED ROUTES (Requires Auth) ==========

// POST /admin/logout - Admin logout
router.post("/logout", authenticateAdmin, adminController.logout);

// GET /admin/profile - Get admin profile
router.get("/profile", authenticateAdmin, adminController.getAdminProfile);

// PUT /admin/change-password - Change password
router.put(
  "/change-password",
  authenticateAdmin,
  changePasswordValidation,
  adminController.changePassword
);

// GET /admin/activity-logs - Get admin's activity logs
router.get(
  "/activity-logs",
  authenticateAdmin,
  adminController.getActivityLogs
);

// ========== ADMIN MANAGEMENT (Super Admin Only) ==========

// GET /admin/admins - Get all admins (super admin only)
router.get(
  "/admins",
  authenticateAdmin,
  requireSuperAdmin,
  adminController.getAllAdmins
);

// PUT /admin/admins/:adminId - Update admin (super admin only)
router.put(
  "/admins/:adminId",
  authenticateAdmin,
  requireSuperAdmin,
  updateAdminValidation,
  adminController.updateAdmin
);

// DELETE /admin/admins/:adminId - Delete admin (super admin only)
router.delete(
  "/admins/:adminId",
  authenticateAdmin,
  requireSuperAdmin,
  adminController.deleteAdmin
);

// ========== DASHBOARD ==========

// GET /admin/dashboard/stats - Get dashboard statistics
router.get(
  "/dashboard/stats",
  authenticateAdmin,
  adminController.getDashboardStats
);

// ========== REVIEW MODERATION ==========

// GET /admin/reviews/pending - Get pending reviews
router.get(
  "/reviews/pending",
  authenticateAdmin,
  checkPermission("reviews", "moderate"),
  adminController.getPendingReviews
);

// GET /admin/reviews/flagged - Get flagged reviews
router.get(
  "/reviews/flagged",
  authenticateAdmin,
  checkPermission("reviews", "moderate"),
  adminController.getFlaggedReviews
);

// POST /admin/reviews/:reviewId/moderate - Moderate a review
router.post(
  "/reviews/:reviewId/moderate",
  authenticateAdmin,
  checkPermission("reviews", "moderate"),
  moderateReviewValidation,
  adminController.moderateReview
);

// POST /admin/reviews/:reviewId/respond - Respond to a review
router.post(
  "/reviews/:reviewId/respond",
  authenticateAdmin,
  checkPermission("reviews", "respond"),
  respondToReviewValidation,
  adminController.respondToReview
);

// GET /admin/products - Get all products with filters
router.get("/products/", authenticateAdmin, adminController.getAllProducts);

// GET /admin/products/:productId - Get product by ID
router.get(
  "/products/:productId",
  authenticateAdmin,
  adminController.getProductById
);

// POST /admin/products - Create product
router.post(
  "/products/",
  authenticateAdmin,
  uploadAny,
  resizeImages,
  createProductValidation,
  adminController.createProduct,
  handleUploadError
);

// PUT /admin/products/:productId - Update product
router.put(
  "/products/:productId",
  authenticateAdmin,
  uploadAny,
  resizeImages,
  ...updateProductValidation,
  adminController.updateProduct,
  handleUploadError
);

// DELETE /admin/products/:productId - Delete product
router.delete(
  "/products/:productId",
  authenticateAdmin,
  adminController.deleteProduct
);

// PATCH /admin/products/:productId/status - Toggle product status
router.patch(
  "/products/:productId/status",
  authenticateAdmin,
  adminController.toggleProductStatus
);

// PATCH /admin/products/:productId/featured - Toggle featured status
router.patch(
  "/products/:productId/featured",
  authenticateAdmin,
  adminController.toggleFeaturedStatus
);

// ========== ORDER MANAGEMENT ROUTES ==========

// Get all orders with filtering
router.get(
  "/orders",
  authenticateAdmin,

  adminController.getAllOrders
);

// Search orders
router.get(
  "/orders/search",
  authenticateAdmin,

  adminController.searchOrders
);

// Get recent orders (dashboard)
router.get(
  "/orders/recent",
  authenticateAdmin,

  adminController.getRecentOrders
);

// Get overall statistics
router.get(
  "/orders/stats/overall",
  authenticateAdmin,

  adminController.getOverallStats
);

// Get statistics by date range (for charts)
router.get(
  "/orders/stats/by-date",
  authenticateAdmin,

  adminController.getStatsByDateRange
);

// Get orders by status
router.get(
  "/orders/status/:status",
  authenticateAdmin,

  adminController.getOrdersByStatus
);

// Get single order by ID
router.get("/orders/:orderId", authenticateAdmin, adminController.getOrderById);

// Update order status
router.patch(
  "/orders/:orderId/status",
  authenticateAdmin,
  orderValidator.validateUpdateOrderStatus,
  adminController.updateOrderStatus
);

// Cancel order (admin)
router.post(
  "/orders/:orderId/cancel",
  authenticateAdmin,
  orderValidator.validateCancelOrder,
  adminController.cancelOrder
);

// Create Category
router.post(
  "/category/",
  authenticateAdmin,
  checkPermission("manage_categories"),
  uploadSingle, // Add upload middleware
  resizeImages,
  createCategoryValidator,
  adminController.createCategory,
  handleUploadError
);

// Update Category
router.put(
  "/category/:id",
  authenticateAdmin,
  checkPermission("manage_categories"),
  categoryIdValidator,
  uploadSingle, // Add upload middleware
  resizeImages,
  updateCategoryValidator,
  adminController.updateCategory,
  handleUploadError
);

// Delete Category
router.delete(
  "/category/:id",
  authenticateAdmin,
  requireSuperAdmin,
  categoryIdValidator,
  adminController.deleteCategory
);

// Create SubCategory
router.post(
  "/subcategory/",
  authenticateAdmin,
  checkPermission("manage_categories"),
  createSubCategoryValidator,
  adminController.createSubCategory
);

// Update SubCategory
router.put(
  "/subcategory/:id",
  authenticateAdmin,
  checkPermission("manage_categories"),
  updateSubCategoryValidator,
  adminController.updateSubCategory
);

// Delete SubCategory
router.delete(
  "/subcategory/:id",
  authenticateAdmin,
  requireSuperAdmin,
  subCategoryIdValidator,
  adminController.deleteSubCategory
);

// Create Hero
router.post(
  "/hero",
  authenticateAdmin,
  requireSuperAdmin,
  uploadSingle, // Add upload middleware
  resizeImages,
  createHeroValidator,
  adminController.createHero,
  handleUploadError
);

// Update Hero
router.put(
  "/hero/:id",
  authenticateAdmin,
  requireSuperAdmin,
  uploadSingle, // Add upload middleware
  resizeImages,
  updateHeroValidator,
  adminController.updateHero,
  handleUploadError
);

// Activate Hero
router.patch(
  "/hero/:id/activate",
  authenticateAdmin,
  requireSuperAdmin,
  setActiveValidator,
  adminController.setActiveHero
);

// Delete Hero
router.delete(
  "/hero/:id",
  authenticateAdmin,
  requireSuperAdmin,
  deleteHeroValidator,
  adminController.deleteHero
);

// Get all packs
router.get("/packs", authenticateAdmin, adminController.getAllPacks);

// Get single pack by ID
router.get(
  "/packs/:id",
  authenticateAdmin,
  packIdValidator,
  adminController.getPackById
);

// Create pack
router.post(
  "/packs",
  authenticateAdmin,
  uploadAny,
  resizeImages,
  createPackValidator,
  adminController.createPack,
  handleUploadError
);

// Update pack with optional new images
router.put(
  "/packs/:id",
  authenticateAdmin,
  uploadAny, // Upload middleware - handles file uploads
  resizeImages, // Image processing middleware
  updatePackValidator, // Validation
  adminController.updatePack,
  handleUploadError // Error handling for upload
);

// Delete pack
router.delete(
  "/packs/:id",
  authenticateAdmin,
  requireSuperAdmin, // Only super admins can delete
  packIdValidator,
  adminController.deletePack
);

// Toggle pack status
router.patch(
  "/packs/:id/status",
  authenticateAdmin,
  checkPermission("manage_packs"),
  packIdValidator,
  adminController.togglePackStatus
);

// Toggle pack featured status
router.patch(
  "/packs/:id/featured",
  authenticateAdmin,
  checkPermission("manage_packs"),
  packIdValidator,
  adminController.togglePackFeatured
);

module.exports = router;
