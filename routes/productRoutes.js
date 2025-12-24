// Updated product routes (variant routes removed)

const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const reviewController = require("../controllers/reviewController");
const passport = require("passport");
const authenticate = passport.authenticate("jwt", { session: false });
const optionalAuth = (req, res, next) => {
  passport.authenticate("jwt", { session: false }, (err, user) => {
    if (user) {
      req.user = user;
    }
    next();
  })(req, res, next);
};
const {
  createReviewValidation,
  updateReviewValidation,
  flagReviewValidation,
} = require("../validators/reviewValidator");

const {
  uploadSingle,
  resizeImages,
  handleUploadError,
} = require("../middleware/upload");

// ========== PRODUCT ROUTES ==========

// GET /products - Get all products with filters
router.get("/", productController.getAllProducts);

// GET /products/search - Search products
router.get("/search", productController.searchProducts);

// GET /products/best-sellers - Get best seller products
router.get("/best-sellers", productController.getBestSellers);

// GET /products/featured - Get featured product
router.get("/featured", productController.getFeaturedProduct);

// GET /products/hero - Get hero products
router.get("/hero", productController.getHeroProducts);

// GET /products/organic - Get organic products
router.get("/organic", productController.getOrganicProducts);

// GET /products/nectar/:nectarSource - Get products by nectar source
router.get(
  "/nectar/:nectarSource",
  productController.getProductsByNectarSource
);

// GET /products/subcategory/:subcategoryId - Get products by subcategory
router.get(
  "/subcategory/:subcategoryId",
  productController.getProductsBySubcategory
);

// GET /products/subcategories - Get products by multiple subcategories
router.get("/subcategories", productController.getProductsBySubcategories);

// GET /products/:productId/stats - Get product statistics
router.get("/:productId/stats", productController.getProductStats);

// GET /products/:productId/related - Get related products
router.get("/:productId/related", productController.getRelatedProducts);

// GET /products/:productId/check-stock - Check product stock
router.get("/:productId/check-stock", productController.checkStock);

// GET /products/slug/:slug - Get product by slug (must be after other routes)
router.get("/slug/:slug", productController.getProductBySlug);

// GET /products/:productId - Get product by ID (must be last)
router.get("/:productId", productController.getProductById);

// ========== REVIEW ROUTES (nested under products) ==========

// GET /products/:productId/reviews - Get all reviews for a product
router.get("/:productId/reviews", reviewController.getProductReviews);

// GET /products/:productId/reviews/stats - Get review statistics for a product
router.get("/:productId/reviews/stats", reviewController.getReviewStats);

// POST /products/:productId/reviews - Create a review (requires auth)
router.post(
  "/:productId/reviews",
  authenticate,
  uploadSingle,
  resizeImages,
  createReviewValidation,
  reviewController.createReview,
  handleUploadError
);

// GET /products/:productId/reviews/:reviewId - Get specific review (optional auth for helpful status)
router.get(
  "/:productId/reviews/:reviewId",
  optionalAuth,
  reviewController.getReviewById
);

// PUT /products/:productId/reviews/:reviewId - Update a review (requires auth)
router.put(
  "/:productId/reviews/:reviewId",
  authenticate,
  uploadSingle,
  resizeImages,
  updateReviewValidation,
  reviewController.updateReview,
  handleUploadError
);

// DELETE /products/:productId/reviews/:reviewId - Delete a review (requires auth)
router.delete(
  "/:productId/reviews/:reviewId",
  authenticate,
  reviewController.deleteReview
);

// POST /products/:productId/reviews/:reviewId/helpful - Mark review as helpful (requires auth)
router.post(
  "/:productId/reviews/:reviewId/helpful",
  authenticate,
  reviewController.markReviewAsHelpful
);

// POST /products/:productId/reviews/:reviewId/not-helpful - Mark review as not helpful (requires auth)
router.post(
  "/:productId/reviews/:reviewId/not-helpful",
  authenticate,
  reviewController.markReviewAsNotHelpful
);

// POST /products/:productId/reviews/:reviewId/flag - Flag/report a review (requires auth)
router.post(
  "/:productId/reviews/:reviewId/flag",
  authenticate,
  flagReviewValidation,
  reviewController.flagReview
);
module.exports = router;
